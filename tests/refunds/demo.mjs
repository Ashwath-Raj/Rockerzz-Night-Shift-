import assert from 'node:assert/strict'
import { refundKey as defective } from '../../apps/payments/seed.mjs'
import { refundKey as correct } from '../../apps/payments/key.mjs'
import { replay, seededHistory } from '../../engine/simulator.mjs'
import { distinct, lostAck } from './fixtures.mjs'

const history = seededHistory(lostAck.approved, lostAck.seed, lostAck.budget)
assert.deepEqual(history, lostAck)
const evidence = {
  history,
  defective: replay(history, defective),
  correct: replay(history, correct),
  distinct: replay(distinct, correct),
}
console.log(JSON.stringify(evidence, null, 2))
