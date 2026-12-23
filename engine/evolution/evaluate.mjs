import assert from 'node:assert/strict'
import { refundKey as seeded } from '../../apps/payments/seed.mjs'
import { refundKey as repaired } from '../../apps/payments/key.mjs'
import { approvals, faults, replay, schedules } from '../simulator.mjs'
import { fingerprint } from '../identity.mjs'
import { configuration, exact, identifier } from './contracts.mjs'
import { digest } from '../../sponsors/tirion.mjs'

export const family = 'refund-search-priority'
export const protocol = 'refund-holdout-v1'
export const rollbackProtocol = 'refund-rollback-v1'
export function evaluatorIdentity() {
  return fingerprint(['./evaluate.mjs','../simulator.mjs','../events.ts','../oracle.mjs',
    '../../apps/payments/worker.mjs','../../apps/payments/seed.mjs','../../apps/payments/key.mjs']
    .map(path => [path,digest(new URL(path,import.meta.url))]))
}

export function checkHoldout(holdout) {
  exact(holdout,['schema','generation','budget','cases'])
  assert.equal(holdout.schema,1)
  assert.match(holdout.generation,identifier)
  assert.ok(Number.isSafeInteger(holdout.budget) && holdout.budget>=1 && holdout.budget<=100)
  assert.ok(Array.isArray(holdout.cases) && holdout.cases.length>=2 && holdout.cases.length<=100)
  const ids = new Set()
  const histories = new Set()
  for (const row of holdout.cases) {
    exact(row,['family','left','right'])
    assert.match(row.family,identifier)
    assert.ok(Number.isSafeInteger(row.left) && row.left>0)
    assert.ok(Number.isSafeInteger(row.right) && row.right>0)
    assert.ok(row.left+row.right<=1000)
    // The public demonstration uses 300 and 200 cents.
    const pair = [row.left,row.right].sort((a,b)=>a-b).join('/')
    assert.ok(pair!=='200/300' && !histories.has(pair) && !ids.has(row.family),'Overlapping holdout case')
    ids.add(row.family)
    histories.add(pair)
  }
  return holdout
}

function trial(row, priority, budget) {
  const order = [priority,...faults.filter(fault=>fault!==priority)]
  const approved = approvals(row.left,row.right)
  let checked = 0
  for (const steps of schedules(2,1,order)) {
    if (checked===budget) break
    checked++
    if (replay({approved,steps},seeded).violation?.reason!=='duplicate') continue
    const passed = replay({approved,steps},repaired).status==='passed'
    return {checked,passed}
  }
  return {checked,passed:false}
}

export function compare(payload, holdout, baseline) {
  checkHoldout(holdout)
  configuration(baseline)
  configuration(payload.config)
  assert.equal(payload.holdout,fingerprint(holdout))
  const rollback=payload.protocol===rollbackProtocol
  assert.ok(rollback || payload.protocol===protocol,'Unknown evaluation protocol')
  assert.equal(payload.evaluator,evaluatorIdentity())
  const cases = holdout.cases.map((row,index) => ({
    case:index+1,
    baseline:trial(row,baseline.priority,holdout.budget),
    candidate:trial(row,payload.config.priority,holdout.budget),
  }))
  const regressed = cases.some(row=>!row.baseline.passed || !row.candidate.passed || row.candidate.checked>row.baseline.checked)
  const improved = cases.some(row=>row.candidate.checked<row.baseline.checked)
  const passed=rollback?cases.every(row=>row.candidate.passed):!regressed && improved
  return {payload:fingerprint(payload),holdout:payload.holdout, evaluator:payload.evaluator,
    budget:holdout.budget,cases,status:passed?'passed':'held'}
}
