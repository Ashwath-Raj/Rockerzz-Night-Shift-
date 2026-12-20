export type Identity = { orderId: string, entitlementId: string }
export type Approval = Identity & { cents: number, capture: number }
export type Effect = Identity & { cents: number, deliveryId: string }
export type Request = Readonly<Approval & { deliveryId: string }>
export type RefundKey = (request: Request) => string | number
export type RefundEvent =
  | { type: 'capture', orderId: string, cents: number }
  | ({ type: 'approve', cents: number } & Identity)
  | ({ type: 'deliver', deliveryId: string } & Identity)
  | { type: 'commit' | 'lost' | 'ack', deliveryId: string }
  | { type: 'restart' }

export type Fault = 'lost' | 'same' | 'crash'
export type Step = [slot: number, outcome: 'ack' | Fault]
export type History = { approved: Approval[], steps: Step[], seed?: number, budget?: number }
export type Observation = {
  eventIndex: number
  generation: number
  event: RefundEvent
  effect: Effect | null
  posted: number | string | null
}

export class InvalidHistory extends Error {
  eventIndex: number

  constructor(eventIndex: number, message: string) {
    super(`Event ${eventIndex}: ${message}`)
    this.name = 'InvalidHistory'
    this.eventIndex = eventIndex
  }
}

function hasFields(value: unknown, fields: string[]): boolean {
  return typeof value === 'object' && value !== null && !Array.isArray(value) &&
    Object.keys(value).length === fields.length && fields.every(key => Object.hasOwn(value, key))
}

const fields = {
  capture: ['type', 'orderId', 'cents'],
  approve: ['type', 'orderId', 'entitlementId', 'cents'],
  deliver: ['type', 'orderId', 'entitlementId', 'deliveryId'],
  commit: ['type', 'deliveryId'],
  lost: ['type', 'deliveryId'],
  ack: ['type', 'deliveryId'],
  restart: ['type'],
} satisfies Record<RefundEvent['type'], string[]>

function validateEvent(event: RefundEvent, index: number) {
  if (!event || typeof event.type !== 'string' || !Object.hasOwn(fields, event.type) ||
      !hasFields(event, fields[event.type]))
    throw new InvalidHistory(index, 'Invalid event schema')
  for (const [key, value] of Object.entries(event)) {
    if (key === 'cents') {
      if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0)
        throw new InvalidHistory(index, 'Invalid approved amount or capture')
    } else if (typeof value !== 'string' || !value.trim()) {
      throw new InvalidHistory(index, 'Invalid identity')
    }
  }
}

type Payment = { capture: number, available: number, entitlements: Map<string, Approval> }
type Attempt = { approval: Approval, committed: boolean }
type Frame = { event: RefundEvent, orderId?: string, request?: Request }

// Resolve all prerequisites before running any handler. Only unacknowledged
// deliveries can retry, and a transport ID cannot migrate to another refund.
export function plan(events: readonly RefundEvent[]) {
  if (!Array.isArray(events) || !events.length) throw new InvalidHistory(0, 'Invalid history')
  const payments = new Map<string, Payment>()
  const owners = new Map<string, Approval>()
  const inflight = new Map<string, Attempt>()
  const ready = new Set<Approval>()
  const frames: Frame[] = []
  let approvals = 0

  for (let i = 0; i < events.length; i++) {
    validateEvent(events[i], i)
    const event: RefundEvent = { ...events[i] }
    const frame: Frame = { event }
    frames.push(frame)
    if ('orderId' in event) frame.orderId = event.orderId
    switch (event.type) {
      case 'capture': {
        if (payments.has(event.orderId)) throw new InvalidHistory(i, 'Repeated capture')
        payments.set(event.orderId, {
          capture: event.cents, available: event.cents, entitlements: new Map(),
        })
        break
      }
      case 'approve': {
        const { orderId, entitlementId, cents } = event
        const payment = payments.get(orderId)
        if (!payment) throw new InvalidHistory(i, 'Approval before capture')
        if (payment.entitlements.has(entitlementId)) throw new InvalidHistory(i, 'Repeated approval')
        if (cents > payment.available) throw new InvalidHistory(i, 'Invalid approved amount')
        payment.available -= cents
        const approval = { orderId, entitlementId, cents, capture: payment.capture }
        payment.entitlements.set(entitlementId, approval)
        ready.add(approval)
        approvals++
        break
      }
      case 'deliver': {
        const { orderId, entitlementId, deliveryId } = event
        const approval = payments.get(orderId)?.entitlements.get(entitlementId)
        if (!approval || !ready.delete(approval)) throw new InvalidHistory(i, 'Illegal delivery')
        if (owners.has(deliveryId) && owners.get(deliveryId) !== approval)
          throw new InvalidHistory(i, 'Delivery ID already assigned')
        owners.set(deliveryId, approval)
        inflight.set(deliveryId, { approval, committed: false })
        break
      }
      case 'commit':
      case 'lost':
      case 'ack': {
        const attempt = inflight.get(event.deliveryId)
        if (!attempt) throw new InvalidHistory(i, 'No active delivery')
        frame.orderId = attempt.approval.orderId
        if (event.type === 'commit') {
          if (attempt.committed) throw new InvalidHistory(i, 'Repeated commit on one delivery')
          attempt.committed = true
          frame.request = Object.freeze({ ...attempt.approval, deliveryId: event.deliveryId })
        } else {
          if (!attempt.committed) throw new InvalidHistory(i, 'Acknowledgement before commit')
          inflight.delete(event.deliveryId)
          if (event.type === 'lost') ready.add(attempt.approval)
        }
        break
      }
      case 'restart':
        for (const { approval } of inflight.values()) ready.add(approval)
        inflight.clear()
    }
  }
  return { frames, settled: approvals > 0 && !ready.size && !inflight.size }
}

export function validateSeed(seed: number) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError('Expected an unsigned 32-bit seed')
}

export function checkBounds(size: number, budget: number) {
  if (!Number.isInteger(size) || size < 1 || size > 4 || !Number.isInteger(budget) || budget < 0 || budget > size)
    throw new RangeError('Invalid search bound')
}

// Expand the campaign's compact slot grammar into the same events as a
// hand-written replay. Legacy faults include a restart after each failed attempt.
export function expand(history: History) {
  if (!history || !Array.isArray(history.approved) || !history.approved.length ||
      !Array.isArray(history.steps)) throw new InvalidHistory(0, 'Invalid history')
  const { approved, steps, seed, budget } = history
  if (seed !== undefined) validateSeed(seed)
  if (budget !== undefined) checkBounds(approved.length, budget)
  const events: RefundEvent[] = []
  const captures = new Map<string, number>()
  for (const row of approved) {
    if (!hasFields(row, ['orderId', 'entitlementId', 'cents', 'capture']))
      throw new InvalidHistory(events.length, 'Invalid approval schema')
    const { orderId, entitlementId, cents, capture } = row
    if (!captures.has(orderId)) {
      events.push({ type: 'capture', orderId, cents: capture })
      captures.set(orderId, capture)
    } else if (captures.get(orderId) !== capture) {
      throw new InvalidHistory(events.length, 'Invalid approved amount or capture')
    }
    events.push({ type: 'approve', orderId, entitlementId, cents })
  }

  const sequence = approved.map(() => 0)
  let faults = 0
  const attempts = Array.from(steps, (step, tick) => {
    if (!Array.isArray(step) || step.length !== 2 || !Number.isInteger(step[0]) ||
        !approved[step[0]] || !['ack', 'lost', 'same', 'crash'].includes(step[1]))
      throw new InvalidHistory(events.length, 'Illegal delivery')
    const [slot, outcome] = step
    if (outcome !== 'ack' && budget !== undefined && ++faults > budget)
      throw new InvalidHistory(events.length, 'Fault budget exceeded')
    const { orderId, entitlementId } = approved[slot]
    const deliveryId = 'd' + slot + '-' + sequence[slot]
    events.push({ type: 'deliver', orderId, entitlementId, deliveryId })
    if (outcome !== 'crash') events.push({ type: 'commit', deliveryId })
    const eventIndex = events.length - 1
    if (outcome !== 'crash') events.push({ type: outcome === 'ack' ? 'ack' : 'lost', deliveryId })
    if (outcome !== 'ack') events.push({ type: 'restart' })
    if (outcome === 'lost' || outcome === 'crash') sequence[slot]++
    return { tick, slot, outcome, deliveryId, eventIndex }
  })
  return { events, attempts }
}
