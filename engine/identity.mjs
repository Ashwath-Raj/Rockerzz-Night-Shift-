import { createHash } from 'node:crypto'

export function canonical(value) {
  if (Array.isArray(value)) return '[' + Array.from(value, canonical).join(',') + ']'
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype)
    return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}'
  if (value === null || ['string', 'boolean'].includes(typeof value) || Number.isSafeInteger(value))
    return JSON.stringify(value)
  throw new Error('Invalid identity field')
}

export const fingerprint = value => createHash('sha256').update(canonical(value)).digest('hex')
