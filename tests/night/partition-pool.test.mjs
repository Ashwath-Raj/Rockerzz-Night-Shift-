import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expectedBatch } from '../../engine/campaign.mjs'
import { audit, campaign, initial } from '../../engine/frontier.mjs'
import { runPartitionPool } from '../../engine/partition-pool.mjs'
import { store } from '../../engine/store.mjs'

test('Omega audit adapter reassigns a lost process and commits real partitions once',async t=>{
  const root=mkdtempSync(join(tmpdir(),'proofshift-workers-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const state=store(root)
  const ctx={id:'smoke-Ab1234',release:'c'.repeat(64),width:2}
  const progress=initial('boundary')
  const workers=[]
  const pool=(saved,identity,family,parts)=>runPartitionPool(saved,identity,family,parts,{
    started(worker) {
      workers.push(worker)
      if (worker.part===0 && worker.attempt===1) process.kill(worker.pid,'SIGKILL')
    },
  })
  const node=campaign(state,ctx,progress,()=>{},pool).find(item=>item.id==='audit')
  const plan=JSON.stringify({family:'boundary'})
  const verified=JSON.parse(await node.execute({plan}))
  assert.deepEqual(verified,{family:'boundary',first:0,count:2,histories:
    expectedBatch('boundary',0).checked+expectedBatch('boundary',1).checked})
  assert.equal(workers.length,3)
  assert.equal(new Set(workers.map(worker=>worker.pid)).size,3)
  assert.equal(state.events().filter(e=>e.event==='worker.lost').length,1)
  assert.equal(state.events().filter(e=>e.event==='partition.committed').length,2)
  assert.deepEqual(audit(store(root),ctx,progress,'boundary'),verified)
  await node.execute({plan})
  assert.equal(state.events().filter(e=>e.event==='partition.committed').length,2)
  assert.equal(workers.length,3)
})

test('a coordinator restart can validate a staged worker receipt without recomputing it',async t=>{
  const root=mkdtempSync(join(tmpdir(),'proofshift-staged-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const identity={run:'smoke-Cd5678',release:'d'.repeat(64),round:0}
  const output=await runPartitionPool(store(root),identity,'boundary',[0])
  assert.deepEqual(output.get(0),expectedBatch('boundary',0))
  const reopened=store(root)
  const again=await runPartitionPool(reopened,identity,'boundary',[0],{started:()=>assert.fail('Already verified')})
  assert.deepEqual(again,output)
  await assert.rejects(runPartitionPool(reopened,{...identity,round:1},'boundary',[0]),/Invalid partition receipt/)
})
