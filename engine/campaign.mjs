import assert from 'node:assert/strict'
import { expand } from './events.ts'
import { byCode, fingerprint } from './identity.mjs'
import { approvals, replay, schedules } from './simulator.mjs'

// The three families have disjoint identity arrangements. Enumerate the integer
// triangle 1 <= a, 1 <= b, a+b <= 1000 by increasing distance from full capture.
export const families = ['shared', 'split', 'boundary']
export const batchSize = 32
const rows = 499500
export const partitions = Math.ceil(rows / batchSize)

export function fixture(family, index) {
  if (!families.includes(family) || !Number.isInteger(index) || index < 0 || index >= rows)
    throw new Error('Invalid campaign coordinate')
  let a = index % 999 + 1
  let b = Math.floor(index / 999) + 1
  if (a + b > 1000) {
    a = 1000 - a
    b = 1001 - b
  }
  const items = approvals(a,b,true)
  if (family === 'split') {
    items[1].orderId = 'order-2'
    items[2].cents = a
    items.push({ orderId:'order-1', entitlementId:'B', cents:b, capture:1000 })
  }
  if (family === 'boundary') {
    items[0].orderId = items[1].orderId = 'customer:01'
    items[2].orderId = 'customer'
    items[2].entitlementId = '01:A'
    items[2].cents = 1000
  }
  return items
}

// Pinned independently of the iterator. Hash the ordered schedules, including each
// attempt, so a duplicate in place of a missing schedule cannot pass on count alone.
const plans = {
  3: { schedules:3354, coverage:'376cf822a03a4d06c106d8e3ad3a5804752388f3c53f1de43d045337d7228908' },
  4: { schedules:10464, coverage:'a2c138f40cf6225d8ed915b8dd7c1c156539c1a2dc6ba1d5a5fab6dfac7e228b' },
}

export function expectedBatch(family, part) {
  if (!families.includes(family) || !Number.isInteger(part) || part < 0 || part >= partitions)
    throw new Error('Invalid partition')
  const start = part * batchSize
  const end = Math.min(start + batchSize, rows)
  const size = family === 'split' ? 4 : 3
  const plan = plans[size]
  const checked = (end - start) * plan.schedules
  return { family, part, start, end, checked, posts:checked * size, ...plan, status:'passed' }
}

// A pass must account for the requested attempts, including acknowledgements.
// Check indexed entries so sparse arrays cannot masquerade as complete traces.
function complete(result, approved, steps) {
  if (result?.status !== 'passed' || result.settled !== true || result.violation !== null ||
      !Array.isArray(result.violations) || result.violations.length ||
      !Array.isArray(result.trace) || result.trace.length !== steps.length ||
      !Array.isArray(result.effects) || result.effects.length !== approved.length ||
      !Array.isArray(result.events)) return false
  const {events,attempts} = expand({approved,steps})
  if (events.length !== result.events.length) return false
  for (const {tick,slot,outcome,deliveryId,eventIndex} of attempts) {
    const entry = result.trace[tick]
    const observed = result.events[eventIndex]
    if (!observed || entry?.tick !== tick || entry.slot !== slot || entry.outcome !== outcome ||
        entry.deliveryId !== deliveryId || entry.eventIndex !== eventIndex ||
        entry.generation !== observed.generation || entry.posted !== observed.posted ||
        entry.effect !== observed.effect) return false
  }
  let posted = 0
  for (let i=0; i<events.length; i++) {
    const expected = events[i]
    const observed = result.events[i]
    const event = observed?.event
    if (observed?.eventIndex !== i || event?.type !== expected.type ||
        event.orderId !== expected.orderId || event.entitlementId !== expected.entitlementId ||
        event.cents !== expected.cents || event.deliveryId !== expected.deliveryId) return false
    if (observed.effect !== null) {
      const effect = result.effects[posted++]
      if (event.type !== 'commit' || effect?.deliveryId !== event.deliveryId ||
          effect.orderId !== observed.effect?.orderId || effect.entitlementId !== observed.effect.entitlementId ||
          effect.cents !== observed.effect.cents) return false
    }
  }
  return posted === approved.length && approved.every(a => result.effects.some(e => e?.orderId === a.orderId &&
    e.entitlementId === a.entitlementId && e.cents === a.cents && e.deliveryId))
}

export function runBatch(keyFor, family, part, { enumerate = schedules, execute = replay, poll = () => {} } = {}) {
  const expected = expectedBatch(family, part)
  const { start, end } = expected
  const size = family === 'split' ? 4 : 3
  const histories = Array.from(enumerate(size, size === 4 ? 2 : 3))
  const coverage = fingerprint(histories)
  assert.equal(coverage, expected.coverage, 'Missing or unexpected schedule')
  for (const steps of histories) {
    steps.forEach(Object.freeze)
    Object.freeze(steps)
  }
  let checked = 0
  let posts = 0
  for (let index = start; index < end; index++) {
    poll()
    const approved = Object.freeze(fixture(family, index).map(Object.freeze))
    for (const steps of histories) {
      const result = execute({ approved, steps }, keyFor)
      checked++
      if (!complete(result,approved,steps)) {
        return { family, part, index, steps, checked, status:result?.status === 'failed' ? 'failed' : 'inconclusive',
          violation:result?.violation ?? null }
      }
      posts += result.effects.length
    }
  }
  const result = { family, part, start, end, checked, posts, schedules:histories.length, coverage, status:'passed' }
  assert.deepEqual(result, expected)
  return result
}

export function validateReceipt(receipt, identity, family, part) {
  assert.deepEqual(Object.keys(identity).sort(byCode),['release','round','run'])
  assert.match(identity.run,/^(smoke|qualification)-[a-zA-Z0-9]{6}$/)
  assert.match(identity.release,/^[a-f0-9]{64}$/)
  assert.ok(Number.isSafeInteger(identity.round) && identity.round >= 0)
  const batch = expectedBatch(family, part)
  assert.deepEqual(receipt, { ...batch, identity, digest:fingerprint({ identity, batch }) }, 'Invalid partition receipt')
  return batch
}

export function sealReceipt(batch, identity, family, part) {
  const receipt = { ...batch, identity, digest:fingerprint({ identity, batch }) }
  validateReceipt(receipt, identity, family, part)
  return receipt
}
