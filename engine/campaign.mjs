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

export function runBatch(keyFor, family, part) {
  if (!Number.isInteger(part) || part < 0 || part >= partitions) throw new Error('Partition exhausted')
  const start = part * batchSize
  const end = Math.min(start + batchSize, rows)
  const size = family === 'split' ? 4 : 3
  const histories = Array.from(schedules(size, size === 4 ? 2 : 3))
  let checked = 0
  let posts = 0
  for (let index = start; index < end; index++) {
    const approved = fixture(family, index)
    for (const steps of histories) {
      const result = replay({ approved, steps }, keyFor)
      checked++
      if (result.status !== 'passed') return { family, part, index, steps, checked, violation: result.violation }
      posts += result.effects.length
    }
  }
  return { family, part, start, end, checked, posts, schedules: histories.length }
}
