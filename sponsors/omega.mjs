import { PrivateJournal } from '../engine/journal.mjs'
import { safeErrors, sanitized } from '../engine/redact.mjs'
import assert from 'node:assert/strict'
import { fork } from 'node:child_process'
import { once } from 'node:events'
import {
  appendFileSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs'
import { basename, join } from 'node:path'
import {
  AgentWorkflowRunner,
  OmegaRuntime,
  OllamaChatProvider,
  ProviderRegistry,
  ToolRegistry,
  agentStep,
  defineWorkflow,
  inputStep,
  outputStep,
  tool,
  toolStep,
} from '@future-agi/omega-core'
import { events, shift } from '../src/data.ts'
import { firstDivergence } from './divergence.mjs'
import { runDirectory } from './run-directory.mjs'
import { generate, checkCandidate, digest } from './tirion.mjs'

if (import.meta.main) safeErrors()

// Spike only. These are the workbench's seeded ledger records, not a live payment stream.
const root = '.proofshift'
const model = process.env.SPIKE_MODEL || 'gemma4:e2b-it-q4_K_M'
const withTirion = process.env.SPIKE_TIRION === '1'
// Only the supervisor chooses a private run directory. Workers receive it over IPC.
if (process.argv.length !== 2) throw new Error('The Omega drill does not take arguments')
mkdirSync(root, { recursive: true, mode: 0o700 })
if (!lstatSync(root).isDirectory()) throw new Error('Expected a local run directory')
const [task] = process.send ? await once(process, 'message') : []
const mode = task?.phase
if (process.send && mode !== 'interrupt' && mode !== 'resume')
  throw new Error('Invalid worker phase')
const dir = process.send ? runDirectory(task.dir) : mkdtempSync(join(root, 'omega-'))
const path = (name) => join(dir, name)
const read = (name) => JSON.parse(readFileSync(path(name), 'utf8'))
const log = (event, fields = {}) => {
  const summary = { at: new Date().toISOString(), pid: process.pid, event }
  const line = JSON.stringify(sanitized({ ...summary, ...fields }))
  appendFileSync(path('events.jsonl'), line + '\n', { flush: true, mode: 0o600 })
  // Keep checkpoint and model output out of terminal logs.
  console.log(JSON.stringify(sanitized({ ...summary, dir })))
}
function save(name, record) {
  writeFileSync(path(name + '.tmp'), JSON.stringify(sanitized(record)), { flush: true })
  renameSync(path(name + '.tmp'), path(name))
}

function role(id, instructions, properties) {
  const provider = new OllamaChatProvider({
    id,
    model,
    baseUrl: 'http://127.0.0.1:11434',
    think: false,
    numCtx: withTirion ? 16384 : 4096,
    options: { temperature: 0, seed: 42, num_predict: 160 },
    totalTimeoutMs: 180000,
    format: {
      type: 'object',
      properties,
      required: Object.keys(properties),
      additionalProperties: false,
    },
    fetch: async (url, init) => {
      if (String(url).endsWith('/api/chat')) log('model.request', { role: id, model })
      return fetch(url, init)
    },
  })
  const agent = { id, name: id, instructions, model: provider.id, tools: [] }
  return { provider, agent }
}
const cartographer = role(
  'cartographer',
  'Choose the earliest event for which original and candidate cumulative cents are unequal. Return JSON.',
  { eventId: { type: 'string', enum: events.map((e) => e.id) }, reason: { type: 'string' } },
)
const investigator = role(
  'investigator',
  'You investigate a refund ledger. Same entitlement posted on two different deliveries means DUPLICATE. Return JSON.',
  {
    verdict: { type: 'string', enum: ['DUPLICATE', 'DISTINCT', 'UNKNOWN'] },
    entitlement: { type: 'string' },
  },
)

function workflow() {
  return defineWorkflow({
    id: 'proofshift-spike',
    name: 'Locate and diagnose a ledger divergence',
    steps: [
      inputStep(),
      agentStep('locate', cartographer.agent, {
        input:
          'Find the FIRST differing row. Rows in time order (id,original,candidate): {{input.rows}}',
      }),
      ...(withTirion
        ? [toolStep('edit', 'edit', { arguments: { selection: '{{nodes.locate.content}}' } })]
        : []),
      toolStep('inspect', 'inspect', {
        arguments: {
          selection: '{{nodes.locate.content}}',
          artifact: withTirion ? '{{nodes.edit.content}}' : 'checked-in',
        },
      }),
      agentStep('diagnose', investigator.agent, {
        input:
          '{{input.contract}} Compare the two posted records in {{nodes.inspect.content}}. What happened? Include the repeated entitlement letter.',
      }),
      outputStep('final', { inputFrom: 'nodes.diagnose.content' }),
    ],
  }).workflow
}

function recordedPosts(selection) {
  const { eventId } = JSON.parse(selection)
  const index = events.findIndex((row) => row.id === eventId)
  assert.equal(eventId, firstDivergence(events).id)
  const record = events[index]
  const previous = events
    .slice(0, index)
    .find((row) => row.kind === 'Ledger' && row.payload.entitlement === record.payload.entitlement)
  assert.ok(previous && previous.payload.delivery_id !== record.payload.delivery_id)
  return JSON.stringify(
    [previous, record].map(({ id, payload }) => ({
      id,
      entitlement: payload.entitlement,
      delivery: payload.delivery_id,
    })),
  )
}
function createRunner() {
  const tools = new ToolRegistry()
  if (withTirion)
    tools.register(
      tool({
        name: 'edit',
        description: 'Delegate a bounded ledger comparison helper to headless Tirion.',
        annotations: { readOnly: false, idempotent: false },
        inputSchema: { selection: 'string' },
        execute: ({ selection }) => {
          recordedPosts(selection)
          return generate(dir, model, log)
        },
      }),
    )
  tools.register(
    tool({
      name: 'inspect',
      description: 'Inspect the selected delivery against the first posting.',
      annotations: { readOnly: true },
      inputSchema: { selection: 'string', artifact: 'string' },
      execute: async ({ selection, artifact }) => {
        log('inspect.started', { selection, artifact })
        if (mode === 'interrupt') {
          // Stop inside a live tool invocation, after Omega committed the previous superstep.
          process.send('in-flight')
          await new Promise((resolve) => setTimeout(resolve, 30000))
          throw new Error('Supervisor missed the interruption window')
        }
        if (withTirion) {
          const file = path('divergence.mjs')
          assert.equal(digest(file), artifact)
          assert.equal(checkCandidate(file), 'pass')
          log('artifact.reused', { sha256: artifact })
        }
        const posts = recordedPosts(selection)
        log('inspect.completed', { posts: JSON.parse(posts) })
        return posts
      },
    }),
  )
  const providers = new ProviderRegistry()
    .register(cartographer.provider)
    .register(investigator.provider)
  return new AgentWorkflowRunner({
    runtime: new OmegaRuntime({ tools, providers }),
    journal: {
      store: new PrivateJournal(path('journal.json')),
      runId: basename(dir),
    },
    agents: [cartographer.agent, investigator.agent],
    onEvent(event) {
      if (event.kind !== 'workflow.checkpointed') return
      const { workflowRunId, checkpoint } = event
      save('checkpoint.json', { workflowRunId, checkpoint })
      log('checkpoint', {
        workflowRunId,
        id: checkpoint.id,
        phase: checkpoint.phase,
        step: checkpoint.superstep,
        completed: checkpoint.completedNodeIds,
        next: checkpoint.nextNodeIds,
      })
    },
  })
}
async function worker() {
  const runner = createRunner()
  if (mode === 'interrupt') {
    const rows = events.map((e) => [e.id, e.original, e.candidate].join(',')).join('; ')
    const result = await runner.run(workflow(), { input: { rows, contract: shift.contract } })
    throw new Error(
      'Workflow ended before interruption: ' + JSON.stringify(result.error ?? result.status),
    )
  }
  const { workflowRunId, checkpoint } = read('checkpoint.json')
  assert.deepEqual(checkpoint.nextNodeIds, ['inspect'])
  log('resume', { from: workflowRunId, next: checkpoint.nextNodeIds })
  const result = await runner.resume(workflow(), { input: checkpoint.state.input }, { checkpoint })
  assert.equal(result.status, 'succeeded', JSON.stringify(result.error))
  assert.notEqual(result.id, workflowRunId)
  const executed = result.steps
    .filter((s) => s.superstep > checkpoint.superstep)
    .map((s) => s.nodeId)
  assert.deepEqual(executed, ['inspect', 'diagnose', 'final'])
  const output = JSON.parse(result.output)
  assert.equal(output.verdict, 'DUPLICATE')
  assert.equal(output.entitlement, firstDivergence(events).payload.entitlement)
  log('resumed.completed', { workflowRunId: result.id, executed, output })
}
async function launch(phase) {
  const child = fork(import.meta.filename, [], {
    execArgv: [],
    stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
  })
  child.on('message', (msg) => {
    if (phase === 'interrupt' && msg === 'in-flight') child.kill('SIGKILL')
  })
  const deadline = setTimeout(() => child.kill('SIGTERM'), withTirion ? 690000 : 240000)
  try {
    const exited = once(child, 'exit')
    child.send({ phase, dir })
    const [code, signal] = await exited
    log('process.exit', { phase, worker: child.pid, code, signal })
    if (phase === 'interrupt') assert.equal(signal, 'SIGKILL')
    else assert.equal(code, 0)
  } finally {
    clearTimeout(deadline)
  }
}
async function spike() {
  log('start', { dir, trace: shift.trace, source: 'src/data.ts fixture', model, withTirion })
  await launch('interrupt')
  const saved = read('checkpoint.json')
  assert.deepEqual(
    saved.checkpoint.completedNodeIds,
    withTirion ? ['input', 'locate', 'edit'] : ['input', 'locate'],
  )
  save('before-kill.json', saved)
  await launch('resume')
  const entries = readFileSync(path('events.jsonl'), 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
  const calls = entries.filter((e) => e.event === 'model.request').map((e) => e.role)
  assert.deepEqual(calls, ['cartographer', 'investigator'])
  const starts = entries.filter((e) => e.event === 'inspect.started')
  assert.equal(starts.length, 2)
  assert.notEqual(starts[0].pid, starts[1].pid)
  assert.ok(starts.every((e) => e.selection === saved.checkpoint.state.nodes.locate.content))
  assert.equal(entries.filter((e) => e.event === 'inspect.completed').length, 1)
  if (withTirion) {
    const edits = entries.filter((e) => e.event === 'tirion.started')
    assert.ok(edits.length >= 1 && edits.length <= 2)
    assert.ok(edits.every((e) => e.pid === starts[0].pid))
    assert.equal(entries.filter((e) => e.event === 'artifact.reused').length, 1)
  }
  log('pass', {
    omegaModelRequests: calls,
    reused: withTirion ? ['locate', 'edit'] : ['locate'],
    retried: 'inspect',
  })
}
if (mode) await worker()
else await spike()
