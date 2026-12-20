import assert from 'node:assert/strict'
import test from 'node:test'
import { auditTrace, checkLedger } from '../../engine/oracle.mjs'

// Hand-written observations, independent of the simulator, keys and worker.
// The reported balance is deliberately wrong to catch reliance on it.
const orderId = 'example'
const a = { orderId, entitlementId: 'A', cents: 300 }
const b = { orderId, entitlementId: 'B', cents: 200 }
const approved = [a, b].map(row => ({ ...row, capture: 500 }))
const observation = (event, effect = null) => ({ event, effect, posted: 0 })
const start = [
  observation({ type: 'capture', orderId, cents: 500 }),
  observation({ type: 'approve', ...a }),
  observation({ type: 'approve', ...b }),
]
function attempt(row, deliveryId, outcome, effect) {
  return [
    observation({ type: 'deliver', orderId, entitlementId: row.entitlementId, deliveryId }),
    observation({ type: 'commit', deliveryId }, effect && { ...effect, deliveryId }),
    observation({ type: outcome, deliveryId }),
  ]
}

test('the oracle detects a duplicate and a capture breach from effects alone', () => {
  const report = auditTrace([...start, ...attempt(a, 'one', 'lost', a), ...attempt(a, 'two', 'ack', a)])
  assert.equal(report.status, 'failed')
  assert.equal(report.settled, false)
  assert.deepEqual(report.violations, [
    { reason: 'duplicate', eventIndex: 7, orderId, entitlementId: 'A',
      expected: { posts: 1 }, observed: { posts: 2 } },
    { reason: 'over-capture', eventIndex: 7, orderId, entitlementId: 'A',
      expected: { cents: 500 }, observed: { cents: 600 } },
  ])
})

test('a missing distinct effect is a failure only at the final acknowledgement', () => {
  const events = [...start, ...attempt(a, 'one', 'ack', a), ...attempt(b, 'two', 'ack', null)]
  const partial = auditTrace(events.slice(0, -1))
  assert.equal(partial.status, 'inconclusive')
  assert.equal(partial.violation, null)
  assert.deepEqual(auditTrace(events).violation, {
    reason: 'missing', eventIndex: 8, orderId, entitlementId: 'B',
    expected: { posts: 1 }, observed: { posts: 0 },
  })
})

test('unapproved, swapped and wrong partial amounts fail even if the final total is correct', () => {
  const wrong = auditTrace([...start,
    ...attempt(a, 'one', 'ack', { ...a, cents: 250 }),
    ...attempt(b, 'two', 'ack', { ...b, cents: 250 }),
  ])
  assert.deepEqual(wrong.violations.map(issue => issue.reason), ['amount', 'amount'])
  assert.deepEqual(wrong.violation.expected, { cents: 300 })
  assert.deepEqual(wrong.violation.observed, { cents: 250 })
  const swapped = auditTrace([...start, ...attempt(a, 'one', 'ack', b), ...attempt(b, 'two', 'ack', a)])
  assert.equal(swapped.violation.reason, 'unexpected-post')
  assert.equal(checkLedger(approved, [{ ...a, orderId: 'elsewhere' }], false), 'unapproved')
  assert.equal(checkLedger(approved, [a, a], false), 'duplicate')
  assert.equal(checkLedger(approved, [a], true), 'missing')
  assert.equal(checkLedger(approved, [b, a], true), null)
})
