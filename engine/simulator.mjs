import { post } from '../apps/payments/worker.mjs'
import { checkBounds, expand, plan, validateSeed } from './events.ts'
import { auditTrace } from './oracle.mjs'

/** @import { Approval, Effect, Fault, History, Observation, RefundEvent, RefundKey, Step } from './events.ts' */

/** @type {readonly Fault[]} */
export const faults = Object.freeze(['lost', 'same', 'crash'])

/** @param {History} history */
export function validate(history) {
  return plan(expand(history).events).settled
}

/**
 * Run one fresh, in-memory payment service. Each event is one virtual tick.
 * @param {readonly RefundEvent[]} schedule
 * @param {RefundKey} keyFor
 */
export function simulate(schedule, keyFor) {
  const { frames } = plan(schedule)
  /** @type {Map<string | number, Effect>} */
  let ledger = new Map()
  /** @type {Map<string, bigint>} */
  const balances = new Map()
  /** @type {Observation[]} */
  const events = []
  let generation = 1

  for (const [eventIndex, { event, request, orderId }] of frames.entries()) {
    if (event.type === 'restart') {
      // The plan requeues in-flight messages. Recover only committed rows,
      // including their original keys, without re-running the handler.
      ledger = structuredClone(ledger)
      generation++
    }
    // A worker commit appends at most one row. Read the ledger itself so a
    // handler's return value cannot stand in for an observed business effect.
    const priorSize = ledger.size
    if (request) post(ledger, request, keyFor)
    const effect = ledger.size > priorSize ? [...ledger.values()][priorSize] : null
    if (effect) {
      const prior = balances.get(effect.orderId) ?? 0n
      balances.set(effect.orderId, prior + BigInt(effect.cents))
    }
    const total = orderId === undefined ? null : balances.get(orderId) ?? 0n
    const posted = total === null ? null : total > Number.MAX_SAFE_INTEGER ? String(total) : Number(total)
    events.push({ eventIndex, generation, event, effect, posted })
  }
  return { events, effects: [...ledger.values()], ...auditTrace(events) }
}

/**
 * Keep the per-attempt trace and tick used by existing witnesses and campaigns.
 * @param {History} history
 * @param {RefundKey} keyFor
 */
export function replay(history, keyFor) {
  const { events, attempts } = expand(history)
  const result = simulate(events, keyFor)
  const trace = attempts.map(attempt => {
    const { generation, effect, posted } = result.events[attempt.eventIndex]
    return { ...attempt, generation, effect, posted }
  })
  const violations = result.violations.map(issue => {
    const tick = attempts.find(step => step.eventIndex === issue.eventIndex)?.tick ?? attempts.length
    return { ...issue, tick }
  })
  return {
    ...result,
    ...(history.seed !== undefined && { seed: history.seed }),
    ...(history.budget !== undefined && { budget: history.budget }),
    trace, violations, violation: violations[0] ?? null,
  }
}

/**
 * Draw a bounded schedule using a local 32-bit linear congruential generator.
 * Each slot may fault once, then must finish. No wall clock or global RNG.
 * @param {Approval[]} approved
 * @param {number} seed
 * @param {number} [budget]
 * @returns {History}
 */
export function seededHistory(approved, seed, budget = approved?.length) {
  validateSeed(seed)
  validate({ approved, steps: [] })
  checkBounds(approved.length, budget)
  let state = seed
  /** @param {number} length */
  function pick(length) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor(state * length / 0x100000000)
  }
  const pending = [...approved.keys()]
  const used = new Set()
  /** @type {Step[]} */
  const steps = []
  while (pending.length) {
    const index = pick(pending.length)
    const slot = pending[index]
    const choice = used.size < budget && !used.has(slot) ? pick(faults.length + 1) : 0
    steps.push([slot, choice ? faults[choice - 1] : 'ack'])
    if (choice) used.add(slot)
    else pending.splice(index, 1)
  }
  return { seed, budget, approved: approved.map(row => ({ ...row })), steps }
}

/** @typedef {{pending: number[], used: number[], steps: Step[]}} ScheduleNode */
/**
 * Breadth first. Every pending slot may finish, or take one fault within budget.
 * @param {number} size
 * @param {number} budget
 * @param {readonly Fault[]} order
 */
export function* schedules(size, budget, order = faults) {
  checkBounds(size, budget)
  if (!Array.isArray(order) || order.some(item => !faults.includes(item)) || new Set(order).size !== order.length)
    throw new Error('Invalid fault order')
  /** @type {ScheduleNode[]} */
  let frontier = [{ pending: Array.from({length: size}, (_, i) => i), used: [], steps: [] }]
  while (frontier.length) {
    /** @type {ScheduleNode[]} */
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
