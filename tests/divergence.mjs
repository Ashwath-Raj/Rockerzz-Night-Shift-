import assert from 'node:assert/strict'
import { firstDivergence } from '../sponsors/divergence.mjs'
import { events } from '../src/data.ts'

const same = Object.freeze({ original: 0, candidate: 0 })
const extra = Object.freeze({ original: 300, candidate: 0 })
const missing = Object.freeze({ original: 0, candidate: 300 })

assert.equal(firstDivergence([]), null)
assert.equal(firstDivergence([same]), null)
assert.equal(firstDivergence([extra]), extra)
assert.equal(firstDivergence(Object.freeze([same, missing, extra])), missing)
assert.equal(firstDivergence(events)?.id, 'EV-06')
console.log('5 divergence checks passed')
