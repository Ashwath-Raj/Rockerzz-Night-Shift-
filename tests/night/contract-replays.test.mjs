import test from 'node:test'
import assert from 'node:assert/strict'
import { inventoryFixture, inventoryReplay, deliveryFixture, deliveryReplay } from '../../engine/contract-replays.mjs'

test('terminal cancellation releases the unfulfilled stock and ignores late confirmation',()=>{
  const base=inventoryReplay(10,inventoryFixture,true)
  const fixed=inventoryReplay(10,inventoryFixture)
  assert.equal(base.passed,false)
  assert.deepEqual(base.rows.at(-1).issues,['terminal-reservation'])
  assert.equal(fixed.passed,true)
  assert.equal(fixed.rows.at(-1).available,7)
  assert.equal(fixed.rows.at(-1).balances[0].fulfilled,3)
  assert.equal(fixed.rows.at(-1).balances[0].reserved,0)
  assert.throws(()=>inventoryReplay(6,inventoryFixture),/Insufficient/)
})

test('the same logical delivery produces one outbox effect after restart',()=>{
  const base=deliveryReplay(deliveryFixture,true)
  const fixed=deliveryReplay(deliveryFixture)
  assert.deepEqual(base.issues,['duplicate-outbox'])
  assert.equal(fixed.rows.at(-1).generation,2)
  assert.equal(fixed.rows.at(-1).acknowledged,1)
  assert.deepEqual(fixed.rows.at(-1).effects,[{transition:'shipment',value:2,delivery:'d1'}])
  assert.ok(fixed.passed)
  assert.deepEqual(deliveryReplay(deliveryFixture.slice(0,1)).issues,['missing-outbox'])
})
