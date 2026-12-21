import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validateCheckpoint } from '../../engine/team.mjs'
import { steps } from '../../engine/repair.mjs'

const json = path => JSON.parse(readFileSync(path,'utf8'))
const before = json('runs/milestone/before-kill.json')
const after = json('runs/milestone/checkpoint.json')
const input = after.state.input
const sequence = steps(null,false)

test('archived before-kill and finished Omega checkpoints pass with their original input',()=>{
  assert.equal(validateCheckpoint(before,input,sequence),before)
  assert.equal(validateCheckpoint(after,input,sequence),after)
})

const mutations = {
  'wrong input':c => { c.state.input = {signals:'{}'} },
  'agent owner':c => { c.state.nodes.plan.agentId = 'investigator'; c.state.steps[1].output.agentId = 'investigator' },
  'decision outside options':c => { c.state.nodes.plan.content = '{"priority":"merge"}'; c.state.steps[1].output.content = c.state.nodes.plan.content },
  'extra decision field':c => { c.state.nodes.plan.content = '{"priority":"lost","x":1}'; c.state.steps[1].output.content = c.state.nodes.plan.content },
  'failed tool':c => { c.state.nodes.search.ok = false; c.state.steps[2].output.ok = false },
  'failed step':c => { c.state.steps[3].status = 'failed' },
  'node and step disagree':c => { c.state.nodes.repair.content = '[]' },
  'unlinked run ID':c => { c.state.steps[1].runtimeRunId = 'run_other' },
  'logical name as run ID':c => { c.state.nodes.plan.id = 'plan'; c.state.steps[1].output.id = 'plan'; c.state.steps[1].runtimeRunId = 'plan' },
  'edit marked read-only':c => { c.state.nodes.repair.metadata.annotations.readOnly = true; c.state.steps[4].output.metadata.annotations.readOnly = true },
  'reordered completion':c => { c.completedNodeIds = ['input','search','plan','diagnose','repair'] },
  'skipped node':c => { c.nextNodeIds = ['final'] },
  'unknown phase':c => { c.phase = 'failed' },
  'broken dependency':c => { c.state.steps[2].input = {content:'forged'} },
  'forged extra node':c => { c.state.nodes.verify = {ok:true} },
}

for (const [name,mutate] of Object.entries(mutations)) test('rejects ' + name,()=>{
  const copy = structuredClone(before)
  mutate(copy)
  assert.throws(()=>validateCheckpoint(copy,input,sequence))
})

test('finished checkpoint rejects a final output that differs from verification',()=>{
  const copy = structuredClone(after)
  copy.state.nodes.final = '{"status":"local-pass"}'
  copy.state.steps[6].output = copy.state.nodes.final
  assert.throws(()=>validateCheckpoint(copy,input,sequence),/Final output/)
})
