import { hostedProvider } from '../sponsors/hosted.mjs'
import { PrivateJournal } from './journal.mjs'
import { sanitized } from './redact.mjs'
import { fingerprint } from './identity.mjs'
import assert from 'node:assert/strict'
import {
  AgentWorkflowRunner, OmegaRuntime, OllamaChatProvider, ProviderRegistry, ToolRegistry,
  tool, agentStep, toolStep, inputStep, outputStep, defineWorkflow,
} from '@future-agi/omega-core'

export const agentTimeoutMs = 180000
export const model = 'gemma4:e2b-it-q4_K_M'
export function role(id, instructions, field, options) {
  return {id, instructions, field, options}
}

function register(role, log, providers, guard, cloud, policy) {
  const {id, field, instructions, options} = role
  const schema = {type:'object', properties:{[field]:{type:'string',enum:options}},
    required:[field], additionalProperties:false}
  const provider = policy ? {
    id,supports:['text'],requestModel:'local-rules-v1',
    async generate({tools,signal}) {
      assert.equal(tools.length,0)
      signal?.throwIfAborted()
      guard()
      const selected=policy(role)
      assert.ok(options.includes(selected),'Local policy selected an unavailable option')
      log('agent.request',{role:id,model:'local-rules-v1',provider:'local-policy'})
      return {content:JSON.stringify({[field]:selected})}
    },
  } : cloud ? hostedProvider(role,schema,guard,log) : new OllamaChatProvider({
    id, model, baseUrl:'http://127.0.0.1:11434', think:false, numCtx:16384,
    options:{temperature:0, seed:42, num_predict:96}, totalTimeoutMs:agentTimeoutMs,
    format:schema,
    fetch: async (url, init) => {
      guard()
      if (String(url).endsWith('/api/chat')) log('agent.request',{role:id,model})
      return fetch(url,init)
    },
  })
  providers.register(provider)
  return {id,name:id,instructions,model:id,tools:[]}
}

// Model output is data. A tool acts only on a JSON object with exactly the
// one expected field set to an offered option; anything else throws first.
export function decision(content, field, options) {
  let value
  try { value = JSON.parse(content) } catch { throw new Error('Malformed agent decision') }
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).length !== 1 || !Object.hasOwn(value, field) || !options.includes(value[field]))
    throw new Error('Agent decision outside the offered options')
  return value[field]
}

// Check a saved Omega checkpoint against the workflow we are about to run,
// before reusing it or resuming from it. Omega's generated run and tool-call
// IDs are kept and checked against their step records, never against the
// logical step names.
export function validateCheckpoint(saved, input, sequence) {
  const order = ['input', ...sequence.map(n => n.id), 'final']
  assert.ok(['after_superstep','finished'].includes(saved?.phase), 'Unexpected checkpoint phase')
  const done = saved.completedNodeIds
  assert.ok(Array.isArray(done) && done.length >= 1, 'Missing completed nodes')
  assert.deepEqual(done, order.slice(0, done.length), 'Completed nodes out of order')
  assert.deepEqual(saved.scheduledNodeIds, done, 'Scheduled and completed nodes differ')
  const finished = saved.phase === 'finished'
  assert.equal(finished, done.length === order.length, 'Phase disagrees with completed nodes')
  assert.deepEqual(saved.nextNodeIds, finished ? [] : [order[done.length]], 'Unexpected next node')
  const {nodes, steps} = saved.state
  assert.deepEqual(saved.state.input, input, 'Checkpoint input differs')
  assert.deepEqual(new Set(Object.keys(nodes)), new Set(done), 'Unexpected checkpoint nodes')
  assert.ok(Array.isArray(steps) && steps.length === done.length, 'Step records disagree')
  let previous
  done.forEach((id, i) => {
    const step = steps[i]
    assert.ok(step.nodeId === id && step.status === 'succeeded' && step.superstep === i,
      'Unsuccessful or reordered step ' + id)
    const node = nodes[id]
    if (id === 'input') {
      assert.deepEqual([node, step.input, step.output], [input, input, input], 'Input step differs')
    } else if (id === 'final') {
      assert.equal(step.kind, 'output')
      assert.ok(typeof node === 'string' && node === previous.content && step.output === node,
        'Final output differs from last step')
    } else {
      const spec = sequence[i-1]
      assert.deepEqual(step.output, node, 'Step output differs from node ' + id)
      if (spec.role) {
        const {id:agent, field, options} = spec.role
        assert.ok(step.kind === 'agent' && node.agentId === agent, 'Wrong owner for ' + id)
        assert.ok(/^run_/.test(node.id) && step.runtimeRunId === node.id, 'Unlinked agent run ' + id)
        assert.equal(typeof step.input, 'string')
        decision(node.content, field, options)
      } else {
        assert.ok(step.kind === 'tool' && node.name === id && node.ok === true, 'Failed tool ' + id)
        assert.ok(/^tool_call_/.test(node.id) && typeof node.content === 'string', 'Malformed tool ' + id)
        assert.equal(node.metadata?.annotations?.readOnly, !spec.edit, 'Wrong tool annotations ' + id)
        assert.deepEqual(step.input, previous, 'Tool input is not the previous output ' + id)
      }
    }
    previous = node
  })
  return saved
}

export async function runTeam(state, name, input, sequence, guard = () => {}, cloud = false, policy) {
  const tools = new ToolRegistry()
  const providers = new ProviderRegistry()
  const agents = []
  const steps = [inputStep()]
  for (const node of sequence) {
    if (node.role) {
      const agent = register(node.role, state.log, providers, guard, cloud, policy)
      agents.push(agent)
      steps.push(agentStep(node.id, agent, {input:node.prompt}))
    } else {
      tools.register(tool({
        name:node.id, description:node.description,
        inputSchema:Object.fromEntries(Object.keys(node.args).map(k=>[k,'string'])),
        annotations:{readOnly:!node.edit, idempotent:!node.edit},
        execute:(...args)=>{ guard(); return node.execute(...args) },
      }))
      steps.push(toolStep(node.id, node.id, {arguments:node.args}))
    }
  }
  steps.push(outputStep('final', {inputFrom:'nodes.' + sequence.at(-1).id + '.content'}))
  const workflow = defineWorkflow({id:name,name,steps}).workflow
  const runner = new AgentWorkflowRunner({
    runtime:new OmegaRuntime({providers,tools}), agents,
    journal:{store:new PrivateJournal(state.path('journal.json')),runId:name},
    onEvent(event) {
      if(event.kind !== 'workflow.checkpointed') return
      const {checkpoint,workflowRunId}=event
      if(checkpoint.phase !== 'failed') state.save('checkpoint.json',checkpoint)
      state.log('omega.checkpoint',{workflowRunId,phase:checkpoint.phase,done:checkpoint.completedNodeIds,next:checkpoint.nextNodeIds,
        checkpoint:checkpoint.id,digest:fingerprint(sanitized(JSON.parse(JSON.stringify(checkpoint))))})
    },
  })
  const saved = state.has('checkpoint.json') && validateCheckpoint(state.read('checkpoint.json'), input, sequence)
  if (saved && saved.phase === 'finished') return saved.state.nodes[sequence.at(-1).id].content
  if (saved) state.log('omega.resume',{id:saved.id,next:saved.nextNodeIds})
  const result = saved ? await runner.resume(workflow,{input:saved.state.input},{checkpoint:saved}) :
    await runner.run(workflow,{input})
  if (result.status !== 'succeeded') throw new Error('Omega workflow held: ' + result.status)
  return result.output
}
