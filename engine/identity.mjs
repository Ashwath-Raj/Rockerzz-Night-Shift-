import { createHash } from 'node:crypto'

// UTF-16 code-unit order, the same as a default sort, so fingerprints stay stable.
export const byCode = (a, b) => (a < b ? -1 : Number(a > b))

export function canonical(value) {
  if (Array.isArray(value)) return '[' + Array.from(value, canonical).join(',') + ']'
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype)
    return '{' + Object.keys(value).sort(byCode).map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}'
  if (value === null || ['string', 'boolean'].includes(typeof value) || Number.isSafeInteger(value))
    return JSON.stringify(value)
  throw new Error('Invalid identity field')
}

export const fingerprint = value => createHash('sha256').update(canonical(value)).digest('hex')

// Keep the complete checkpoint private. Show a stable, fixed-width digest on camera.
export const checkpointLabel = saved => fingerprint(saved).slice(0,16)
