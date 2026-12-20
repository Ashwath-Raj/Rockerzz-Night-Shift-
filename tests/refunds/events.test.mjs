import assert from 'node:assert/strict'
import test from 'node:test'
import { refundKey as correct } from '../../apps/payments/key.mjs'
import { refundKey as defective } from '../../apps/payments/seed.mjs'
import { InvalidHistory } from '../../engine/events.ts'
import { replay, seededHistory, simulate, validate } from '../../engine/simulator.mjs'
import { lostAck } from './fixtures.mjs'

const orderId = 'order-1'
const capture = { type: 'capture', orderId, cents: 1000 }
const approveA = { type: 'approve', orderId, entitlementId: 'A', cents: 300 }
const approveB = { ...approveA, entitlementId: 'B', cents: 200 }
const first = { type: 'deliver', orderId, entitlementId: 'A', deliveryId: 'one' }
const second = { ...first, entitlementId: 'B', deliveryId: 'two' }
const commit = { type: 'commit', deliveryId: 'one' }
const lost = { type: 'lost', deliveryId: 'one' }
const ack = { type: 'ack', deliveryId: 'one' }
const restart = { type: 'restart' }
const prefix = [capture, approveA, first]
const retry = [
  { ...first, deliveryId: 'retry' },
  { ...commit, deliveryId: 'retry' },
  { ...ack, deliveryId: 'retry' },
]

test('loss can redeliver without restart and safety fails before the last acknowledgement', () => {
  const pending = [...prefix, commit, lost, ...retry.slice(0, 2)]
  const result = simulate(pending, defective)
  assert.equal(result.status, 'failed')
  assert.equal(result.settled, false)
  assert.equal(result.violation.eventIndex, 6)
  assert.equal(result.violation.reason, 'duplicate')
  assert.ok(result.events.every(row => row.generation === 1))
  assert.equal(simulate(pending, correct).status, 'inconclusive')
  assert.equal(simulate([...pending, retry[2]], correct).status, 'passed')
})

test('restart discards an uncommitted attempt and recovers a committed row without an ack', () => {
  const before = simulate([...prefix, restart, ...retry], defective)
  assert.equal(before.status, 'passed')
  assert.deepEqual(before.effects.map(row => row.deliveryId), ['retry'])
  const after = [...prefix, commit, restart, ...retry]
  const result = simulate(after, correct)
  assert.equal(result.status, 'passed')
  assert.deepEqual(result.effects.map(row => row.deliveryId), ['one'])
  assert.equal(result.events[6].generation, 2)
  assert.equal(result.events[6].effect, null)
  assert.equal(simulate(after, defective).violation.reason, 'duplicate')
})

test('interleaved deliveries may commit and acknowledge in different orders', () => {
  const result = simulate([
    capture, approveA, approveB, first, second,
    { ...commit, deliveryId: 'two' }, commit, ack, { ...ack, deliveryId: 'two' },
  ], correct)
  assert.equal(result.status, 'passed')
  assert.deepEqual(result.effects.map(row => row.entitlementId), ['B', 'A'])
  assert.equal(result.events.at(-1).posted, 500)
})

test('incomplete histories remain inconclusive even when the full amount has posted', () => {
  for (const events of [[capture], prefix, [...prefix, commit], [...prefix, commit, lost]]) {
    const result = simulate(events, correct)
    assert.equal(result.status, 'inconclusive')
    assert.deepEqual(result.violations, [])
  }
  assert.equal(validate({ ...lostAck, steps: [[0, 'ack']] }), false)
  assert.equal(validate(lostAck), true)
})

test('rejects invalid causal transitions at their event index before invoking the worker', () => {
  const invalid = [
    [approveA], [capture, capture], [capture, first], [capture, approveA, approveA],
    [...prefix, first], [...prefix, ack], [...prefix, lost], [...prefix, commit, commit],
    [...prefix, restart, commit], [...prefix, commit, restart, ack],
    [...prefix, commit, lost, ack], [...prefix, commit, ack, retry[0]],
    [...prefix, commit, lost, approveB, { ...second, deliveryId: 'one' }],
  ]
  for (const events of invalid) {
    assert.throws(() => simulate(events, () => assert.fail('invalid plan reached worker')),
      error => error instanceof InvalidHistory && error.eventIndex === events.length - 1)
  }
})

test('rejects malformed schemas, IDs, compact steps and unsafe or excessive amounts', () => {
  for (const cents of [0, -1, 0.1, '300', NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => simulate([{ ...capture, cents }], correct), InvalidHistory)
    assert.throws(() => simulate([capture, { ...approveA, cents }], correct), InvalidHistory)
  }
  for (const event of [null, {}, { type: 'toString' }, { type: 'restart', id: 1 },
    { ...first, deliveryId: ' ' }, { ...first, deliveryId: 7 }, { ...first, cents: 999 },
    { ...approveA, entitlementId: '' }, { ...approveB, cents: 701 }]) {
    assert.throws(() => simulate([capture, approveA, event], correct), InvalidHistory)
  }
  const [a, b] = lostAck.approved
  for (const approved of [[], [a, { ...b, capture: 999 }], [a, { ...b, cents: 701 }]])
    assert.throws(() => validate({ approved, steps: [] }), InvalidHistory)
  for (const step of [null, [0, 'ack', 1], [1.5, 'lost'], ['0', 'ack'], [2, 'ack'], [1, 'unknown']])
    assert.throws(() => replay({ approved: [a, b], steps: [step] }, correct), InvalidHistory)
  for (const seed of [-1, 1.5, 2 ** 32, NaN, '2'])
    assert.throws(() => seededHistory([a], seed), /32-bit seed/)
  assert.throws(() => seededHistory([a], 2, 2), /search bound/)
  assert.throws(() => validate({ ...lostAck, budget: 0 }), /Fault budget exceeded/)
})

test('an excessive duplicate reports both safety failures without rounding large totals', () => {
  const cents = Number.MAX_SAFE_INTEGER
  const events = [{ ...capture, cents }, { ...approveA, cents }, first, commit, lost, ...retry]
  assert.equal(simulate(events, correct).status, 'passed')
  const result = simulate(events, defective)
  assert.deepEqual(result.violations.map(issue => issue.reason), ['duplicate', 'over-capture'])
  assert.deepEqual(result.violations[1].expected, { cents })
  assert.deepEqual(result.violations[1].observed, { cents: '18014398509481982' })
  assert.equal(result.events.at(-1).posted, '18014398509481982')
  assert.doesNotThrow(() => JSON.stringify(result))
})
