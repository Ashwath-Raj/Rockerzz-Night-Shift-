import assert from 'node:assert/strict'
import test from 'node:test'
import { refundKey as defective } from '../../apps/payments/seed.mjs'
import { refundKey as correct } from '../../apps/payments/key.mjs'
import regressionCase from '../../apps/payments/retry.test.json' with { type: 'json' }
import { approvals, replay, schedules, seededHistory, simulate, validate } from '../../engine/simulator.mjs'
import { discover } from '../../engine/witness.mjs'
import { regression } from '../../engine/verification.mjs'
import { lostAck, distinct } from './fixtures.mjs'

test('seed 2 reproduces the same schedule and byte-identical evidence in fresh runs', () => {
  function evidence() {
    const history = seededHistory(approvals(), 2, 1)
    assert.deepEqual(history, lostAck)
    return JSON.stringify([history, replay(history, defective), replay(history, correct)])
  }
  assert.equal(evidence(), evidence())
  assert.notDeepEqual(seededHistory(approvals(), 12345, 1).steps, lostAck.steps)
})

test('lost acknowledgement changes the delivery ID and exposes the second A below capture', () => {
  const result = replay(lostAck, defective)
  assert.equal(result.status, 'failed')
  assert.deepEqual(result.events.slice(3, 10).map(row => row.event.type),
    ['deliver', 'commit', 'lost', 'restart', 'deliver', 'commit', 'ack'])
  assert.deepEqual(result.trace.map(row => row.posted), [300, 600, 800])
  assert.deepEqual(result.effects.map(row => [row.entitlementId, row.deliveryId]),
    [['A', 'd0-0'], ['A', 'd0-1'], ['B', 'd1-0']])
  assert.deepEqual(result.violations, [{
    reason: 'duplicate', eventIndex: 8, tick: 1, orderId: 'order-1', entitlementId: 'A',
    expected: { posts: 1 }, observed: { posts: 2 },
  }])
})

test('the corrected worker posts exactly the two approved partials on the same history', () => {
  const result = replay(lostAck, correct)
  assert.equal(result.status, 'passed')
  assert.equal(result.violation, null)
  assert.deepEqual(result.trace.map(row => row.posted), [300, 300, 500])
  assert.deepEqual(result.effects.map(row => [row.entitlementId, row.cents]), [['A', 300], ['B', 200]])
  assert.equal(result.events[8].effect, null)
  assert.equal(result.events[8].generation, 2)
  assert.deepEqual(simulate(result.events.map(row => row.event), correct).events, result.events)
})

test('equal partial refunds in reverse order reach exact capture and defeat order-wide deduplication', () => {
  const result = replay(distinct, correct)
  assert.equal(result.status, 'passed')
  assert.deepEqual(result.effects.map(row => row.entitlementId), ['B', 'A'])
  assert.equal(result.trace.at(-1).posted, 500)
  const wrong = replay(distinct, request => request.orderId)
  assert.deepEqual(wrong.violation, {
    reason: 'missing', orderId: 'order-1', entitlementId: 'A', eventIndex: 8, tick: 2,
    expected: { posts: 1 }, observed: { posts: 0 },
  })
})

test('same-ID redelivery and repeated fresh IDs leave one effect with the corrected key', () => {
  const approved = lostAck.approved.slice(0, 1)
  const same = { approved, steps: [[0, 'same'], [0, 'ack']] }
  for (const key of [correct, defective]) {
    const result = replay(same, key)
    assert.equal(result.status, 'passed')
    assert.deepEqual(result.trace.map(row => row.deliveryId), ['d0-0', 'd0-0'])
    assert.equal(result.effects.length, 1)
  }
  const repeated = { approved, steps: [[0, 'lost'], [0, 'lost'], [0, 'ack']] }
  assert.equal(replay(repeated, correct).effects.length, 1)
  assert.equal(replay(repeated, defective).effects.length, 3)
})

test('bounded search still reduces the failure and the existing regression rejects the defective key', () => {
  const witness = discover(defective)
  assert.deepEqual(witness.reduced.steps, [[0, 'lost'], [0, 'ack']])
  assert.equal(witness.failure.violation.reason, 'duplicate')
  assert.equal(replay(witness.control, defective).status, 'passed')
  assert.equal(replay(witness.reduced, correct).status, 'passed')
  regression(regressionCase, correct)
  assert.throws(() => regression(regressionCase, defective), /exactly one refund/)
})

test('all 3,354 bounded schedules preserve independent orders, repeated local IDs and exact totals', () => {
  const approved = approvals(137, 863, true)
  const seen = new Set()
  for (const steps of schedules(3, 3)) {
    seen.add(JSON.stringify(steps))
    const result = replay({ approved, steps }, correct)
    assert.equal(result.status, 'passed')
    assert.equal(result.effects.length, 3)
    for (const row of approved) {
      const effect = result.effects.find(e => e.orderId === row.orderId && e.entitlementId === row.entitlementId)
      assert.equal(effect?.cents, row.cents)
    }
  }
  assert.equal(seen.size, 3354)
  for (let i = 0; i < 128; i++) {
    const history = seededHistory(approved, i * 0x2000000)
    assert.ok(seen.has(JSON.stringify(history.steps)))
    assert.equal(validate(history), true)
  }
})
