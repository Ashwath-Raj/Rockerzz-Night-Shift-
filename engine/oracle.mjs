/** @import { Approval, Identity, Observation } from './events.ts' */
/**
 * @typedef {Identity & { cents: number }} Posting
 * @typedef {'unapproved' | 'duplicate' | 'amount' | 'over-capture' | 'missing' | 'unexpected-post'} Reason
 * @typedef {{ posts: number } | { cents: number | string } | Identity} Result
 * @typedef {Identity & { reason: Reason, eventIndex: number, expected: Result, observed: Result }} Violation
 */

// Match the business contract field by field. A transport ID can identify the
// delivery being handled, but never determines whether a refund was posted.
function ledgerContract() {
  /** @type {Approval[]} */
  const approved = []
  /** @type {Map<Approval, number>} */
  const counts = new Map()
  /** @type {Map<string, bigint>} */
  const totals = new Map()
  /** @type {Violation[]} */
  const violations = []

  /** @param {Identity} identity */
  function approvalFor({ orderId, entitlementId }) {
    return approved.find(row => row.orderId === orderId && row.entitlementId === entitlementId)
  }

  /**
   * @param {Posting} effect
   * @param {number} eventIndex
   */
  function observe(effect, eventIndex) {
    const { orderId, entitlementId, cents } = effect
    const context = { eventIndex, orderId, entitlementId }
    const approval = approvalFor(effect)
    if (!approval) {
      violations.push({ ...context, reason: 'unapproved', expected: { posts: 0 }, observed: { posts: 1 } })
    } else {
      const posts = (counts.get(approval) ?? 0) + 1
      counts.set(approval, posts)
      if (posts > 1)
        violations.push({ ...context, reason: 'duplicate', expected: { posts: 1 }, observed: { posts } })
      if (cents !== approval.cents)
        violations.push({ ...context, reason: 'amount', expected: { cents: approval.cents }, observed: { cents } })
    }

    // Even a duplicate or wrong amount contributes to the actual payment total.
    const payment = approval ?? approved.find(row => row.orderId === orderId)
    if (!payment || !Number.isSafeInteger(cents)) return
    const total = (totals.get(orderId) ?? 0n) + BigInt(cents)
    totals.set(orderId, total)
    if (total > payment.capture) {
      const actual = total > Number.MAX_SAFE_INTEGER ? total.toString() : Number(total)
      violations.push({ ...context, reason: 'over-capture',
        expected: { cents: payment.capture }, observed: { cents: actual } })
    }
  }

  /** @param {number} eventIndex */
  function settle(eventIndex) {
    for (const row of approved) {
      if (!counts.has(row)) violations.push({
        eventIndex, orderId: row.orderId, entitlementId: row.entitlementId,
        reason: 'missing', expected: { posts: 1 }, observed: { posts: 0 },
      })
    }
  }
  return { approved, approvalFor, violations, observe, settle }
}

/**
 * Read a validated event stream, ignoring worker keys, reported balances and
 * simulator status. Only a fully acknowledged stream owes all approved effects.
 * @param {readonly Pick<Observation, 'event' | 'effect'>[]} events
 */
export function auditTrace(events) {
  const { approved, approvalFor, violations, observe, settle } = ledgerContract()
  /** @type {Map<string, number>} */
  const captures = new Map()
  /** @type {Map<string, Approval>} */
  const deliveries = new Map()
  /** @type {Set<Approval>} */
  const acknowledged = new Set()
  for (const [eventIndex, { event, effect }] of events.entries()) {
    if (event.type === 'capture') captures.set(event.orderId, event.cents)
    if (event.type === 'approve') {
      const { orderId, entitlementId, cents } = event
      const capture = captures.get(orderId)
      if (capture === undefined) throw new Error('Approval without capture')
      approved.push({ orderId, entitlementId, cents, capture })
    }
    if (event.type === 'deliver') {
      const approval = approvalFor(event)
      if (!approval) throw new Error('Delivery without approval')
      deliveries.set(event.deliveryId, approval)
    }
    if (event.type === 'ack') {
      const approval = deliveries.get(event.deliveryId)
      if (!approval) throw new Error('Acknowledgement without delivery')
      acknowledged.add(approval)
    }
    if (!effect) continue

    observe(effect, eventIndex)
    const intended = event.type === 'commit' ? deliveries.get(event.deliveryId) : undefined
    const { orderId, entitlementId } = effect
    if (!intended || orderId !== intended.orderId || entitlementId !== intended.entitlementId) {
      const expected = intended
        ? { orderId: intended.orderId, entitlementId: intended.entitlementId }
        : { posts: 0 }
      violations.push({ eventIndex, orderId, entitlementId, reason: 'unexpected-post',
        expected, observed: { orderId, entitlementId } })
    }
  }

  const settled = approved.length > 0 && acknowledged.size === approved.length
  if (settled) settle(events.length - 1)
  /** @type {'failed' | 'passed' | 'inconclusive'} */
  const status = violations.length ? 'failed' : settled ? 'passed' : 'inconclusive'
  return { status, settled, violation: violations[0] ?? null, violations }
}

/**
 * Snapshot API for callers without delivery history.
 * @param {Approval[]} approved
 * @param {Posting[]} effects
 * @param {boolean} settled
 */
export function checkLedger(approved, effects, settled) {
  const contract = ledgerContract()
  contract.approved.push(...approved)
  effects.forEach((effect, eventIndex) => contract.observe(effect, eventIndex))
  if (settled) contract.settle(effects.length)
  return contract.violations[0]?.reason ?? null
}
