import {
  AgentWorkflowRunner, OmegaRuntime, OllamaChatProvider, ProviderRegistry, ToolRegistry,
  FileOmegaDurableTaskJournalStore, tool, agentStep, toolStep, inputStep, outputStep, defineWorkflow,
} from '@future-agi/omega-core'

export const model = 'gemma4:e2b-it-q4_K_M'
export function role(id, instructions, field, options) {
  return {id, instructions, field, options}
}

function register(role, log, providers) {
  const {id, field, instructions, options} = role
  const provider = new OllamaChatProvider({
    id, model, baseUrl:'http://127.0.0.1:11434', think:false, numCtx:16384,
    options:{temperature:0, seed:42, num_predict:96}, totalTimeoutMs:180000,
    format:{type:'object', properties:{[field]:{type:'string',enum:options}},
      required:[field], additionalProperties:false},
    fetch: async (url, init) => {
      if (String(url).endsWith('/api/chat')) log('agent.request',{role:id,model})
      return fetch(url,init)
    },
  })
  providers.register(provider)
  return {id,name:id,instructions,model:id,tools:[]}
}

export async function runTeam(state, name, input, sequence) {
  const tools = new ToolRegistry()
  const providers = new ProviderRegistry()
  const agents = []
  const steps = [inputStep()]
  for (const node of sequence) {
    if (node.role) {
      const agent = register(node.role, state.log, providers)
      agents.push(agent)
      steps.push(agentStep(node.id, agent, {input:node.prompt}))
    } else {
      tools.register(tool({
        name:node.id, description:node.description,
        inputSchema:Object.fromEntries(Object.keys(node.args).map(k=>[k,'string'])),
        annotations:{readOnly:!node.edit, idempotent:!node.edit},
        execute:node.execute,
      }))
      steps.push(toolStep(node.id, node.id, {arguments:node.args}))
    }
  }
  steps.push(outputStep('final', {inputFrom:'nodes.' + sequence.at(-1).id + '.content'}))
  const workflow = defineWorkflow({id:name,name,steps}).workflow
  const runner = new AgentWorkflowRunner({
    runtime:new OmegaRuntime({providers,tools}), agents,
    journal:{store:new FileOmegaDurableTaskJournalStore(state.path('journal.json')),runId:name},
    onEvent(event) {
      if(event.kind !== 'workflow.checkpointed') return
      const {checkpoint,workflowRunId}=event
      if(checkpoint.phase !== 'failed') state.save('checkpoint.json',checkpoint)
      state.log('omega.checkpoint',{workflowRunId,phase:checkpoint.phase,done:checkpoint.completedNodeIds,next:checkpoint.nextNodeIds})
    },
  })
  const saved = state.has('checkpoint.json') && state.read('checkpoint.json')
  if (saved && saved.phase === 'finished') return saved.state.nodes[sequence.at(-1).id].content
  if (saved) state.log('omega.resume',{id:saved.id,next:saved.nextNodeIds})
  const result = saved ? await runner.resume(workflow,{input:saved.state.input},{checkpoint:saved}) :
    await runner.run(workflow,{input})
  if (result.status !== 'succeeded') throw new Error('Omega workflow held: ' + result.status)
  return result.output
}
