import { post } from '../apps/payments/worker.mjs'
import { checkLedger } from './oracle.mjs'

export const faults = ['lost', 'same', 'crash']
const outcomes = new Set(['ack', ...faults])

// Each slot starts with an approved refund. A lost ack commits, then redelivers.
// 'same' preserves the transport ID. 'crash' stops before the atomic post.
export function validate({ approved, steps }) {
  if (!Array.isArray(approved) || !approved.length || !Array.isArray(steps))
    throw new Error('Invalid history')
  for (const [index, row] of approved.entries()) {
    if (![row.orderId, row.entitlementId].every(id => typeof id === 'string' && id.length))
      throw new Error('Invalid identity')
    const order = approved.filter(r => r.orderId === row.orderId)
    if (approved.findIndex(r => r.orderId === row.orderId && r.entitlementId === row.entitlementId) !== index)
      throw new Error('Repeated approval')
    if (!Number.isSafeInteger(row.cents) || row.cents <= 0 || !Number.isSafeInteger(row.capture) ||
        order.some(r => r.capture !== row.capture) || order.reduce((n, r) => n + r.cents, 0) > row.capture)
      throw new Error('Invalid approved amount')
  }
  const pending = new Set(approved.keys())
  for (const [slot, result] of steps) {
    if (!pending.has(slot) || !outcomes.has(result)) throw new Error('Illegal delivery')
    if (result === 'ack') pending.delete(slot)
  }
  return pending.size === 0
}

export function replay(history, keyFor) {
  const settled = validate(history)
  const ledger = new Map()
  const effects = []
  const sequence = history.approved.map(() => 0)
  const trace = []
  let violation = null
  let generation = 1
  for (const [tick, [slot, outcome]] of history.steps.entries()) {
    const row = history.approved[slot]
    const deliveryId = 'd' + slot + '-' + sequence[slot]
    const request = { ...row, deliveryId }
    const effect = outcome === 'crash' ? null : post(ledger, request, keyFor)
    if (effect) effects.push(effect)
    const issue = checkLedger(history.approved, effects, false)
    const posted = effects.filter(e => e.orderId === row.orderId).reduce((n, e) => n + e.cents, 0)
    const state = { tick, generation, slot, deliveryId, outcome, effect, posted }
    trace.push(state)
    if (!violation && (issue || posted > row.capture)) {
      violation = { reason: issue ?? 'over-capture', tick, orderId: row.orderId, entitlementId: row.entitlementId }
    }
    if (outcome !== 'ack') generation++
    if (outcome === 'lost' || outcome === 'crash') sequence[slot]++
  }
  if (settled && !violation) {
    const reason = checkLedger(history.approved, effects, true)
    if (reason) violation = { reason, tick: history.steps.length }
  }
  const status = violation ? 'failed' : (settled ? 'passed' : 'inconclusive')
  return { status, violation, effects, trace }
}

// Breadth first. Every pending slot may finish, or take one fault within budget.
export function* schedules(size, budget, order = faults) {
  if (!Number.isInteger(size) || size < 1 || size > 4 || !Number.isInteger(budget) || budget < 0 || budget > size)
    throw new Error('Invalid search bound')
  let frontier = [{ pending: Array.from({length: size}, (_, i) => i), used: [], steps: [] }]
  while (frontier.length) {
    const next = []
    for (const { pending, used, steps } of frontier) {
      if (!pending.length) yield steps
      for (const slot of pending) {
        next.push({ pending: pending.filter(i => i !== slot), used, steps: [...steps, [slot, 'ack']] })
        if (used.length >= budget || used.includes(slot)) continue
        for (const result of order)
          next.push({ pending, used: [...used, slot], steps: [...steps, [slot, result]] })
      }
    }
    frontier = next
  }
}

export function approvals(a = 300, b = 200, shared = false) {
  const approved = [
    { orderId: 'order-1', entitlementId: 'A', cents: a, capture: 1000 },
    { orderId: 'order-1', entitlementId: 'B', cents: b, capture: 1000 },
  ]
  if (shared) approved.push({ orderId: 'order-2', entitlementId: 'A', cents: a, capture: 1000 })
  return approved
}
