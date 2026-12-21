import test from 'node:test'
import assert from 'node:assert/strict'
import { replay, approvals } from '../../engine/simulator.mjs'
import { verify } from '../../engine/verification.mjs'
import { checkLedger } from '../../engine/oracle.mjs'
import { refundKey as corrected } from '../../apps/payments/key.mjs'
import { refundKey as seeded } from '../../apps/payments/seed.mjs'
import generated from '../../apps/payments/retry.test.json' with { type: 'json' }
import { distinct, lostAck } from './fixtures.mjs'

// Plausible repairs a model could propose. Only the corrected key is safe.
const candidates = {
  corrected,
  delivery: seeded,
  entitlementOnly: e => e.entitlementId,
  orderOnly: e => e.orderId,
  amount: e => e.cents,
  joined: e => e.orderId + ':' + e.entitlementId,
}
const total = result => result.trace.at(-1)?.posted
const crossOrder = {approved:approvals(137,137,true), steps:[[0,'lost'],[2,'ack'],[0,'ack'],[1,'ack']]}
const collision = {approved:[{orderId:'a:b',entitlementId:'c',cents:999,capture:1000},
  {orderId:'a',entitlementId:'b:c',cents:1,capture:1000}], steps:[[0,'ack'],[1,'ack']]}

// Expected status of each control per candidate.
const controls = {
  'public incident (seed 2, A lost)':[lostAck, {corrected:'passed', delivery:'failed', entitlementOnly:'passed', orderOnly:'failed', amount:'passed', joined:'passed'}],
  'equal-value entitlements in reverse order':[distinct, {corrected:'passed', delivery:'passed', entitlementOnly:'passed', orderOnly:'failed', amount:'failed', joined:'passed'}],
  'same local IDs across orders':[crossOrder, {corrected:'passed', delivery:'failed', entitlementOnly:'failed', orderOnly:'failed', amount:'failed', joined:'passed'}],
  'delimiter collision':[collision, {corrected:'passed', delivery:'passed', entitlementOnly:'passed', orderOnly:'passed', amount:'passed', joined:'failed'}],
}

for (const [name, [history, expected]] of Object.entries(controls)) test('control: ' + name, () => {
  for (const [candidate, key] of Object.entries(candidates))
    assert.equal(replay(history, key).status, expected[candidate], candidate)
})

test('public incident totals stay 800 on the seed and 500 on the correction', () => {
  assert.equal(total(replay(lostAck, seeded)), 800)
  assert.equal(total(replay(lostAck, corrected)), 500)
  assert.deepEqual(replay(distinct, corrected).effects.map(e => e.cents), [250, 250])
})

test('partial settlement: a missing refund is judged only after every delivery settles', () => {
  const pending = {approved:lostAck.approved, steps:[[0,'ack']]}
  for (const key of Object.values(candidates)) assert.equal(replay(pending, key).status, 'inconclusive')
  const [a, b] = lostAck.approved
  assert.equal(checkLedger(lostAck.approved, [a], false), null)
  assert.equal(checkLedger(lostAck.approved, [a], true), 'missing')
  assert.equal(checkLedger(lostAck.approved, [b, a], true), null)
})

test('swapped effects are rejected even when the total is right', () => {
  const [a, b] = lostAck.approved
  assert.equal(checkLedger(lostAck.approved, [{...a, cents:b.cents}, {...b, cents:a.cents}], true), 'amount')
})

test('only the corrected candidate survives independent verification', () => {
  assert.equal(verify(corrected, generated).checked, 3354)
  for (const [name, key] of Object.entries(candidates)) if (name !== 'corrected')
    assert.throws(() => verify(key, generated), name)
})
