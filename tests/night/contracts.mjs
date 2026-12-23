import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { refundKey } from '../../apps/payments/key.mjs'
import { refundKey as seeded } from '../../apps/payments/seed.mjs'
import generated from '../../apps/payments/retry.test.json' with { type: 'json' }
import { digest } from '../../sponsors/tirion.mjs'
import { validateKey } from '../../engine/artifacts.mjs'
import { checkLedger } from '../../engine/oracle.mjs'
import { fixture, runBatch, partitions } from '../../engine/campaign.mjs'
import { replay, approvals, schedules } from '../../engine/simulator.mjs'
import { discover } from '../../engine/witness.mjs'
import { verify, regression } from '../../engine/verification.mjs'

const approved=approvals()
const [a,b]=approved
const json=file=>JSON.parse(readFileSync(file,'utf8'))

test('lost acknowledgement duplicates only the logical refund and restart changes the delivery ID',()=>{
  const history={ approved, steps:[[0,'lost'],[0,'ack'],[1,'ack']] }
  const original=replay(history,seeded)
  assert.equal(original.violation.reason,'duplicate')
  assert.equal(original.trace[1].posted,600)
  assert.equal(original.trace[1].generation,2)
  assert.equal(original.trace[2].posted,800)
  assert.notEqual(original.trace[0].deliveryId,original.trace[1].deliveryId)
  assert.equal(replay(history,refundKey).trace[2].posted,500)
  assert.equal(replay({approved,steps:[[0,'ack']]},refundKey).status,'inconclusive')
  for(const outcome of ['same','crash']) {
    const control={approved,steps:[[0,outcome],[1,'ack'],[0,'ack']]}
    assert.equal(replay(control,seeded).status,'passed')
  }
})

test('reject invalid requests and causally impossible schedules',()=>{
  for(const cents of [0, -1, 4.5, 1001, Number.NaN]) {
    assert.throws(()=>replay({approved:[{...a,cents}],steps:[]},refundKey), /approved amount/)
  }
  assert.throws(()=>replay({approved:[a,a],steps:[]},refundKey), /Repeated/)
  for (const steps of [[[0,'ack'],[0,'ack']],[[7,'lost']],[[0,'late']]])
    assert.throws(()=>replay({approved,steps},refundKey),/Illegal delivery/)
})

test('oracle enforces amount, authorization, safety and eventual posting',()=>{
  assert.equal(checkLedger(approved,[a],false),null)
  assert.equal(checkLedger(approved,[a],true),'missing')
  assert.equal(checkLedger(approved,[a,a,b],true),'duplicate')
  assert.equal(checkLedger(approved,[{...a,cents:301}],false),'amount')
  assert.equal(checkLedger(approved,[{...a,orderId:'other'}],false),'unapproved')
  assert.equal(checkLedger(approved,[b,a],true),null)
})

test('generated regression fails on the seed for exactly the intended assertion',()=>{
  regression(generated,refundKey)
  assert.throws(()=>regression(generated,seeded), /exactly one refund/)
  const witness=discover(seeded)
  assert.deepEqual(witness,discover(seeded))
  assert.ok(witness.original.steps.length>witness.reduced.steps.length)
  assert.equal(witness.reduced.steps.length,2)
  assert.equal(replay(witness.control,seeded).status,'passed')
  assert.throws(()=>verify(e=>e.entitlementId,generated),/independent orders/)
  assert.equal(verify(refundKey,generated).checked,3354)
  validateKey(readFileSync('apps/payments/key.mjs','utf8'))
  assert.throws(()=>validateKey('export function refundKey(e){return e.deliveryId}'))
})

test('bounded exploration has no repeated schedules or amount coordinates',()=>{
  const plans=Array.from(schedules(3,3), p=>JSON.stringify(p))
  assert.equal(new Set(plans).size,3354)
  const seen=new Set()
  for(let i=0;i<499500;i++) {
    const [x,y]=fixture('shared',i)
    assert.ok(x.cents>0 && y.cents>0 && x.cents+y.cents<=1000)
    seen.add(x.cents*1001+y.cents)
  }
  assert.equal(seen.size,499500)
  assert.equal(runBatch(seeded,'shared',0).violation.reason,'duplicate')
  assert.equal(runBatch(refundKey,'boundary',partitions-1).end,499500)
})

test('real Omega restore kept both Tirion edits, skipped completed agent work and continued',()=>{
  const dir='runs/milestone/'
  const before=json(dir+'before-kill.json')
  const after=json(dir+'checkpoint.json')
  const events=readFileSync(dir+'events.jsonl','utf8').trim().split('\n').map(line=>JSON.parse(line))
  const killed=events.find(e=>e.signal==='SIGKILL')
  const resumed=events.find(e=>e.event==='omega.resume')
  assert.ok(killed && resumed && killed.worker!==resumed.pid)
  assert.equal(resumed.id,before.id)
  assert.deepEqual(before.nextNodeIds,['verify'])
  assert.equal(after.phase,'finished')
  assert.deepEqual(after.nextNodeIds,[])
  for(const step of ['plan','search','diagnose','repair'])
    assert.equal(after.state.nodes[step].content,before.state.nodes[step].content)
  const edits=events.filter(e=>e.event==='edit.accepted')
  assert.equal(edits.length,2)
  assert.deepEqual(edits.map(e=>e.hash),JSON.parse(before.state.nodes.repair.content))
  assert.deepEqual(edits.map(e=>e.hash),['key.mjs','retry.test.json'].map(file=>digest('apps/payments/'+file)))
  const rest=events.slice(events.indexOf(killed)+1)
  assert.ok(!rest.some(e=>['agent.request','tirion.started'].includes(e.event)))
  assert.ok(rest.some(e=>e.event==='verification.passed' && e.rejected==='missing'))
  assert.equal(rest.find(e=>e.event==='batch.completed').checked,107328)
  assert.equal(events.at(-1).code,0)
})
