import assert from 'node:assert/strict'
import { approvals, faults, replay, schedules } from './simulator.mjs'

function omit(history, slot) {
  return {
    approved: history.approved.filter((_, i) => i !== slot),
    steps: history.steps.filter(([i]) => i !== slot).map(([i, result]) => [i > slot ? i - 1 : i, result]),
  }
}

function reduce(original, fault, keyFor) {
  let reduced = original
  for (let i = original.approved.length - 1; i >= 0 && reduced.approved.length > 1; i--) {
    const trial = omit(reduced, i)
    const other = replay(trial, keyFor).violation
    if (other?.reason === fault.reason && other.orderId === fault.orderId &&
        other.entitlementId === fault.entitlementId) reduced = trial
  }
  return reduced
}

export function discover(keyFor, priority = 'lost') {
  assert.ok(faults.includes(priority))
  const order = [priority, ...faults.filter(f => f !== priority)]
  let explored = 0
  for (const steps of schedules(2, 1, order)) {
    const original = { approved: approvals(), steps }
    const result = replay(original, keyFor)
    explored++
    if (result.violation?.reason !== 'duplicate') continue
    assert.deepEqual(replay(original, keyFor), result)
    const reduced = reduce(original, result.violation, keyFor)
    const failure = replay(reduced, keyFor)
    const control = { approved: reduced.approved, steps: [[0, 'ack']] }
    assert.equal(replay(control, keyFor).status, 'passed')
    assert.equal(failure.violation.reason, 'duplicate')
    return { explored, priority, original, reduced, control, failure }
  }
  throw new Error('No duplicate in the bounded search')
}
