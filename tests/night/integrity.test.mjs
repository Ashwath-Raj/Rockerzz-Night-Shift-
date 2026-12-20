import assert from 'node:assert/strict'
import test from 'node:test'
import { replay, schedules } from '../../engine/simulator.mjs'
import { refundKey } from '../../apps/payments/key.mjs'
import { expectedBatch, partitions, runBatch, sealReceipt, validateReceipt } from '../../engine/campaign.mjs'
import { fingerprint } from '../../engine/identity.mjs'

const identity = {run:'qualification-abc123',release:'a'.repeat(64),round:0}
const batch = expectedBatch('shared',0)
const receipt = sealReceipt(batch,identity,'shared',0)
const check = value => validateReceipt(value,identity,'shared',0)

test('null violation cannot authorize failed, incomplete or inconclusive histories', () => {
  for (const result of [null, {}, {status:'failed',violation:null}, {status:'inconclusive',violation:null},
    {status:'passed',violation:null,settled:false},{status:'passed',settled:true,violation:null,violations:[]}]) {
    const actual = runBatch(refundKey,'shared',0,{execute:() => result})
    assert.notEqual(actual.status,'passed')
    assert.throws(() => sealReceipt(actual,identity,'shared',0))
  }
})

test('sparse traces, substituted attempts and partial event evidence never count as a pass', () => {
  for (const change of [
    r => {delete r.trace[0]},r => {r.trace[0].slot++},r => {r.trace[0].tick++},
    r => {r.events.pop()},r => {delete r.events[1]},r => {r.events[2].event.cents++},
    r => {r.events[r.trace[0].eventIndex].effect=null},r => {r.effects[0].deliveryId='other'},
    r => {delete r.effects[0]},r => {r.effects[1]=r.effects[0]},
  ]) {
    const actual = runBatch(refundKey,'shared',0,{execute:(history,key) => {
      const result = replay(history,key)
      change(result)
      return result
    }})
    assert.equal(actual.status,'inconclusive')
    assert.throws(() => sealReceipt(actual,identity,'shared',0))
  }
  assert.throws(() => runBatch(refundKey,'shared',0,{execute:history => history.steps.pop()}),TypeError)
  for (const bad of [null,{}, {...identity,round:-1}, {...identity,extra:true},
    {...identity,release:'unknown'}, {...identity,run:'qualification-../'}])
    assert.throws(() => sealReceipt(batch,bad,'shared',0))
})

test('omitted and substituted schedules fail even at the original count', () => {
  const plans = Array.from(schedules(3,3))
  for (const list of [plans.slice(1), [plans[1],...plans.slice(1)]])
    assert.throws(() => runBatch(refundKey,'shared',0,{enumerate:() => list}), /schedule/)
})

test('coordinates, counts, explicit pass, coverage and run identity all bind the receipt', () => {
  assert.deepEqual(check(receipt),batch)
  for (const key of Object.keys(receipt)) {
    const partial = {...receipt}
    delete partial[key]
    assert.throws(() => check(partial))
  }
  for (const mismatch of [
    {family:'boundary'},{part:1},{start:1},{end:31},{status:'failed',violation:null},
    {status:'inconclusive'},{checked:0},{checked:batch.checked+1},{checked:batch.checked-1},
    {posts:batch.posts-1},{schedules:3353},{coverage:'0'.repeat(64)},{violation:{reason:'duplicate'}},
  ]) {
    const wrong = {...batch,...mismatch}
    assert.throws(() => check({...wrong,identity,digest:fingerprint({identity,batch:wrong})}))
  }
  for (const change of [{run:'other'},{round:1},{release:'other'}])
    assert.throws(() => check(sealReceipt(batch,{...identity,...change},'shared',0)))
  assert.throws(() => check({...receipt,digest:'0'.repeat(64)}))
  assert.throws(() => check(null))
})

test('successful samples retain the original totals and short tail', () => {
  for (const [family,checked,posts] of [['shared',107328,321984],['boundary',107328,321984],['split',334848,1339392]]) {
    const actual = runBatch(refundKey,family,0)
    assert.deepEqual(actual,expectedBatch(family,0))
    assert.equal(actual.checked,checked)
    assert.equal(actual.posts,posts)
    assert.equal(expectedBatch(family,partitions-1).checked,12 * actual.schedules)
  }
})
