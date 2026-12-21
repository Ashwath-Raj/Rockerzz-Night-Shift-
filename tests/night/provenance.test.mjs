import assert from 'node:assert/strict'
import test from 'node:test'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, readdirSync, symlinkSync, writeFileSync, renameSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { setTimeout as pause } from 'node:timers/promises'
import { inspectRepair } from '../../engine/repair-proof.mjs'
import { steps } from '../../engine/repair.mjs'
import { runTeam } from '../../engine/team.mjs'
import { store } from '../../engine/store.mjs'
import { withRun } from '../../engine/runs.mjs'
import { digest } from '../../sponsors/tirion.mjs'
import { repairFixture } from './repair-fixture.mjs'

function temp(t) {
  const base=mkdtempSync(join(tmpdir(),'proofshift resume test '))
  t.after(()=>rmSync(base,{recursive:true,force:true}))
  return base
}
const fixture=t=>repairFixture(temp(t),'repair-Test01',true)
const inspect=f=>inspectRepair(f.state,f.id,steps(f.state,false),f.release,f.main)
const snapshot=dir=>readdirSync(dir).sort().map(name=>[name,digest(join(dir,name))])

for(const [name,mutate] of Object.entries({
  'source':f=>{f.release.manifest.source.commit='e'.repeat(40)},
  'tree':f=>{f.release.manifest.source.tree='e'.repeat(40)},
  'release':f=>{f.release.digest='f'.repeat(64)},
  'main':f=>{f.main.sha='f'.repeat(40)},
  'analysis':f=>{f.main.analysis.revision='a'.repeat(40)},
  'seed':f=>f.update('task.json',x=>{x.seed='a'.repeat(64)}),
  'witness':f=>f.update('witness.json',x=>{x.explored++}),
  'Tirion version':f=>{f.release.manifest.tirion.version='tirion 1.2.3'},
  'executable digest':f=>{f.release.manifest.tirion.sha256='a'.repeat(64)},
  'Omega':f=>{f.release.manifest.omega.core='1.0.0'},
  'model':f=>{f.release.manifest.model.digest='e'.repeat(64)},
  'model tag':f=>{f.release.manifest.model.name='other'},
  'session':f=>f.update('key.mjs.receipt',x=>{x.session='sess_stale'}),
  'base':f=>f.update('key.mjs.receipt',x=>{x.base=null}),
  'regression':f=>f.raw('retry.test.json','{}'),
  'accepted source':f=>f.raw('key.mjs',''),
  'regression receipt':f=>renameSync(join(f.dir,'retry.test.json.receipt'),join(f.dir,'aside')),
  'task':f=>f.update('task.json',x=>{x.id='repair-Wrong1'}),
  'checkpoint ID':f=>f.update('checkpoint.json',x=>{x.id='workflow_checkpoint_other'}),
  'checkpoint input':f=>f.update('checkpoint.json',x=>{x.state.input.release='2'.repeat(64)}),
  'journal path':f=>{
    renameSync(join(f.dir,'journal.json'),join(f.dir,'aside'))
    symlinkSync(join(f.dir,'task.json'),join(f.dir,'journal.json'))
  },
  'journal lineage':f=>f.raw('journal.json',f.state.text('journal.json').replace('workflow_lineage_','workflow_lineage_other')),
  'missing journal':f=>renameSync(join(f.dir,'journal.json'),join(f.dir,'aside')),
  'tool version in event':f=>f.raw('events.jsonl',f.state.text('events.jsonl').replace('tirion 0.5','tirion 0.4')),
})) test('resume holds before dispatch on changed '+name,t=>{
  const f=fixture(t)
  mutate(f)
  const before=snapshot(f.dir)
  assert.throws(()=>inspect(f))
  assert.deepEqual(snapshot(f.dir),before)
})

test('Omega resumes the saved verify step without inference or repeating accepted edits',async t=>{
  const f=fixture(t)
  const {input}=inspect(f)
  const state=store(f.dir)
  const count=state.events().length
  const sequence=steps(state,false)
  await runTeam(state,'refund-repair',input,sequence)
  assert.equal(inspect(f).finished,true)
  await runTeam(state,'refund-repair',input,sequence)
  const after=state.events().slice(count)
  assert.equal(after.filter(e=>e.event==='verification.passed').length,1)
  assert.equal(after.filter(e=>e.event==='batch.completed').length,1)
  assert.ok(!after.some(e=>['agent.request','edit.accepted','tirion.started'].includes(e.event)))
  assert.equal(state.events().filter(e=>e.event==='edit.accepted').length,2)
})

test('orphan holds inherited lock until worker exit',async t=>{
  const base=temp(t)
  const proc=spawnSync(process.execPath,['tests/night/supervisor.mjs','parent',base],{stdio:'ignore',timeout:15000})
  assert.equal(proc.signal,'SIGKILL')
  try {
    await assert.rejects(withRun(base,{mode:'repair'},assert.fail),/active/)
  } finally {
    writeFileSync(join(base,'finish'),'finish')
  }
  for(let i=0;i<200&&!existsSync(join(base,'done'));i++) await pause(25)
  assert.ok(existsSync(join(base,'done')))
  for(let i=0;i<100;i++) {
    try { await withRun(base,{mode:'repair'},()=>{}); return }
    catch(error) { assert.match(error.message,/active/); await pause(20) }
  }
  assert.fail('worker did not release lock')
})

test('linked run ancestors block stop, resume and review before writes',async t=>{
  const root=temp(t)
  const f=repairFixture(root)
  renameSync(join(root,'.proofshift'),join(root,'other'))
  symlinkSync(join(root,'other'),join(root,'.proofshift'))
  const before=snapshot(f.dir)
  for(const [script,...args] of [['repair','stop'],['repair','resume'],['review']]) {
    const res=spawnSync(process.execPath,[resolve('engine/'+script+'.mjs'),...args,f.id],{cwd:root})
    assert.notEqual(res.status,0)
  }
  assert.deepEqual(snapshot(f.dir),before)
})
