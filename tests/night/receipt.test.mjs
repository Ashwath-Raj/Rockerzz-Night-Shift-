import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { repairFixture } from './repair-fixture.mjs'
import { readRun } from '../../engine/projection.mjs'
import { repairProof } from '../../engine/repair.mjs'

function fixture(t) {
  const root=mkdtempSync(join(tmpdir(),'proofshift-receipts-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  return {root,...repairFixture(root)}
}

test('both archived edits on the current verifier bind with complete records',t=>{
  const {root,state,id}=fixture(t)
  assert.equal(repairProof(state,id).status,'local-pass')
  assert.equal(readRun(id,root).integrity,'verified')
})

for (const [name,mutate] of Object.entries({
  'empty digests':f=>f.update('verified.json',v=>{v.hashes=[]}),
  'missing digests':f=>f.update('verified.json',v=>{delete v.hashes}),
  'unrelated source':f=>f.update('key.mjs.receipt',r=>{r.hash='a'.repeat(64)}),
  'swapped receipts':f=>f.save('key.mjs.receipt',f.state.read('retry.test.json.receipt')),
  'different task ID':f=>f.update('task.json',t=>{t.id='repair-Wrong1'}),
  'different revision':f=>f.update('start.json',s=>{s.revision='c'.repeat(40)}),
  'unrelated main':f=>f.update('main.json',m=>{m.sha='a'.repeat(40)}),
  'unrelated candidate gate':f=>f.update('result.json',r=>{r.sonar='passed'}),
  'false verification':f=>f.update('verified.json',v=>{v.extra.status='failed'}),
  'contradictory verdict':f=>f.update('verified.json',v=>{v.status='failed'}),
  'contradictory event':f=>f.raw('events.jsonl',f.state.text('events.jsonl').replace('"reverted":"duplicate"','"reverted":"missing"')),
  'unlinked verification':f=>f.raw('events.jsonl',f.state.text('events.jsonl').replace('"hashes":[','"hashes":["extra",')),
  'local failure':f=>f.update('result.json',v=>{v.status='failed'}),
  ...Object.fromEntries(['key.mjs','retry.test.json','verified.json','witness.json','task.json','checkpoint.json']
    .map(n=>['absent '+n,f=>renameSync(join(f.dir,n),join(f.dir,n+'.aside'))])),
})) test('no positive projection for '+name,t=>{
  const f=fixture(t)
  mutate(f)
  assert.throws(()=>repairProof(f.state,f.id))
  assert.ok(['failed','incomplete','mismatch'].includes(readRun(f.id,f.root).integrity))
})
