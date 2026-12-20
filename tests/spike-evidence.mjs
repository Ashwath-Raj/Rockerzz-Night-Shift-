import assert from 'node:assert/strict'
import { existsSync, lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runDirectory } from '../sponsors/run-directory.mjs'
import { digest } from '../sponsors/tirion.mjs'

// Offline consistency check. Reads evidence as data, never executes files in the run directory.
const archive = 'runs/sponsor-spike'
if (process.argv.length > 3) throw new Error('Expected at most one run directory')
const requested = process.argv[2] ?? archive
const dir = requested === archive ? archive : runDirectory(requested)
function evidenceFile(name) {
  const file = join(dir, name)
  const info = lstatSync(file)
  assert.ok(info.isFile() && info.nlink === 1, 'Expected a regular evidence file')
  return file
}
const read = (name) => readFileSync(evidenceFile(name), 'utf8')
const artifactFile = (name) => evidenceFile(existsSync(join(dir, name)) ? name : name + '.txt')
const journal = read(existsSync(join(dir, 'journal.jsonl')) ? 'journal.jsonl' : 'journal.json')
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line))
const entries = read('events.jsonl')
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line))
const before = JSON.parse(read('before-kill.json'))
const after = JSON.parse(read('checkpoint.json'))
const events = (name) => entries.filter((e) => e.event === name)
function only(name) {
  assert.equal(events(name).length, 1, name)
  return events(name)[0]
}
const exits = events('process.exit')
assert.equal(exits.length, 2)
const [killed, restarted] = exits
assert.equal(killed.signal, 'SIGKILL')
assert.equal(restarted.code, 0)
assert.notEqual(killed.worker, restarted.worker)
assert.equal(only('resume').pid, restarted.worker)
assert.equal(only('resume').from, before.workflowRunId)
assert.equal(before.checkpoint.phase, 'after_superstep')
assert.equal(after.checkpoint.phase, 'finished')
assert.notEqual(before.workflowRunId, after.workflowRunId)
assert.deepEqual(before.checkpoint.completedNodeIds, ['input', 'locate', 'edit'])
assert.deepEqual(before.checkpoint.nextNodeIds, ['inspect'])
assert.deepEqual(after.checkpoint.completedNodeIds, [
  'input',
  'locate',
  'edit',
  'inspect',
  'diagnose',
  'final',
])
assert.deepEqual(after.checkpoint.nextNodeIds, [])
// On restore Omega retains the output but can omit its duplicate toolResult field.
function stepIdentity({ toolResult, ...step }) {
  if (toolResult) assert.deepEqual(toolResult, step.output)
  return step
}
assert.deepEqual(
  after.checkpoint.state.steps.slice(0, 3).map(stepIdentity),
  before.checkpoint.state.steps.map(stepIdentity),
)
assert.equal(after.checkpoint.graphFingerprint, before.checkpoint.graphFingerprint)
assert.ok(Date.parse(before.checkpoint.createdAt) <= Date.parse(killed.at))
assert.ok(Date.parse(killed.at) <= Date.parse(only('resume').at))
assert.deepEqual(
  events('model.request').map((e) => [e.role, e.pid]),
  [
    ['cartographer', killed.worker],
    ['investigator', restarted.worker],
  ],
)
const edits = events('tirion.started')
assert.ok(edits.length >= 1 && edits.length <= 2)
assert.ok(edits.every((e) => e.pid === killed.worker && e.stdin === 'closed'))
const receipts = events('tirion.completed')
assert.equal(receipts.length, edits.length)
assert.ok(
  receipts.every(
    (e) =>
      e.exit === 0 &&
      e.pid === killed.worker &&
      !e.sandboxDegraded &&
      e.permissions.auto_approved === 0,
  ),
)
assert.deepEqual(
  events('inspect.started').map((e) => e.pid),
  [killed.worker, restarted.worker],
)
assert.equal(only('inspect.completed').pid, restarted.worker)
const artifact = before.checkpoint.state.nodes.edit.content
assert.ok(
  events('inspect.started').every(
    (e) => e.selection === before.checkpoint.state.nodes.locate.content && e.artifact === artifact,
  ),
)
const reused = only('artifact.reused')
assert.equal(reused.pid, restarted.worker)
assert.equal(artifact, reused.sha256)
const journalEdits = journal.filter((entry) => entry.input.name === 'edit')
assert.deepEqual(
  journalEdits.map((entry) => entry.status),
  ['started', 'succeeded'],
)
assert.equal(journalEdits[0].stepId, journalEdits[1].stepId)
assert.equal(journalEdits[1].result, artifact)
assert.equal(artifact, digest(artifactFile('divergence.mjs')))
if (edits.length === 2) {
  assert.equal(events('candidate.checked')[0].status, 'missing-export')
  assert.equal(events('candidate.checked')[0].sha256, digest(artifactFile('rejected.mjs')))
}
assert.equal(events('candidate.checked').at(-1).status, 'pass')
assert.equal(events('candidate.checked').at(-1).sha256, artifact)
const final = only('resumed.completed')
assert.equal(final.workflowRunId, after.workflowRunId)
assert.deepEqual(final.output, { verdict: 'DUPLICATE', entitlement: 'A' })
assert.deepEqual(JSON.parse(after.checkpoint.state.nodes.diagnose.content), final.output)
assert.deepEqual(final.executed, ['inspect', 'diagnose', 'final'])
assert.equal(entries.at(-1), only('pass'))
console.log('Consistent checkpoints, Tirion digest, SIGKILL and resumed outcome in', dir)
