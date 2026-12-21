import assert from 'node:assert/strict'
import { approvals, replay, schedules } from './simulator.mjs'
import { discover } from './witness.mjs'
import { byCode } from './identity.mjs'
import { refundKey as original } from '../apps/payments/seed.mjs'

export function regression(test, keyFor) {
  const { orderId, entitlementId, cents, outcomes, expectedPosts } = test
  assert.deepEqual(Object.keys(test).sort(byCode), ['cents','entitlementId','expectedPosts','orderId','outcomes'])
  assert.equal(expectedPosts, 1)
  assert.deepEqual(outcomes, ['lost','ack'])
  for (const field of [orderId, entitlementId]) assert.match(field, /^[a-zA-Z0-9_-]{1,48}$/)
  const result = replay({
    approved: [{ orderId, entitlementId, cents, capture: 1000 }],
    steps: outcomes.map(outcome => [0, outcome]),
  }, keyFor)
  assert.equal(result.effects.length, expectedPosts, 'exactly one refund after lost acknowledgement')
  assert.equal(result.status, 'passed')
}

export function verify(keyFor, test, witness = discover(original)) {
  const { original: full, reduced, control } = witness
  for (const history of [full, reduced]) {
    const failure = replay(history, original)
    assert.equal(failure.violation?.reason, 'duplicate')
    assert.equal(replay(history, keyFor).status, 'passed')
  }
  for (const key of [original, keyFor]) assert.equal(replay(control, key).status, 'passed')
  regression(test, keyFor)
  assert.throws(() => regression(test, original), /exactly one refund after lost acknowledgement/)

  const payments = approvals(137,137,true)
  const crossOrder = {approved: payments, steps: [[0,'lost'],[2,'ack'],[0,'ack'],[1,'ack']]}
  const wrong = replay(crossOrder, e => e.entitlementId)
  assert.equal(wrong.violation?.reason, 'missing')
  assert.equal(replay(crossOrder, keyFor).status, 'passed', 'must preserve independent orders')
  assert.equal(replay({approved: payments, steps: [[0,'lost'],[0,'lost'],[2,'ack'],[1,'ack'],[0,'ack']]}, keyFor).status,'passed')
  const collision = [
    {orderId:'a:b', entitlementId:'c', cents:999, capture:1000},
    {orderId:'a', entitlementId:'b:c', cents:1, capture:1000},
  ]
  assert.equal(replay({approved:collision, steps:[[0,'ack'],[1,'ack']]}, keyFor).status,'passed')
  let checked = 0
  for (const steps of schedules(3,3)) {
    assert.equal(replay({approved:payments, steps}, keyFor).status, 'passed')
    checked++
  }
  return { checked, rejected: wrong.violation.reason, reverted: 'duplicate', corrected: replay(reduced, keyFor) }
}
