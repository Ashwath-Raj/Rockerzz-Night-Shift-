import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { auditTrace } from '../../../engine/oracle.mjs'
import { canonical, fingerprint } from '../../../engine/identity.mjs'
import { chargeId, refundId } from './stripe.mjs'

const identity=/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/

export function validatePlan(plan) {
  assert.match(plan?.charge,chargeId)
  assert.match(plan.order,identity)
  assert.match(plan.currency,/^[a-z]{3}$/)
  assert.ok(Number.isSafeInteger(plan.capture) && plan.capture>0)
  assert.ok(Array.isArray(plan.approved) && plan.approved.length>=1 && plan.approved.length<=100)
  let total=0n
  const ids=new Set()
  const refs=new Set()
  const approved=plan.approved.map(({entitlement,cents,refund})=>{
    assert.match(entitlement,identity)
    assert.match(refund,refundId)
    assert.ok(Number.isSafeInteger(cents) && cents>0)
    assert.ok(!ids.has(entitlement) && !refs.has(refund),'Duplicate approved entitlement or refund reference')
    ids.add(entitlement)
    refs.add(refund)
    total+=BigInt(cents)
    return {entitlement,cents,refund}
  })
  assert.ok(total<=BigInt(plan.capture),'Approvals exceed the internal capture')
  return {charge:plan.charge,order:plan.order,currency:plan.currency,capture:plan.capture,approved}
}

export function reconcile(plan,observed) {
  assert.deepEqual([observed.charge,observed.currency,observed.capture],[plan.charge,plan.currency,plan.capture],
    'Provider capture and internal plan disagree')
  const byRefund=new Map(observed.refunds.map(row=>[row.refund,row]))
  assert.equal(byRefund.size,observed.refunds.length,'Repeated provider refund reference')
  const approved=new Map(plan.approved.map(row=>[row.refund,row]))
  const orderId=plan.order
  const trace=[{event:{type:'capture',orderId,cents:plan.capture}}]
  for (const row of plan.approved)
    trace.push({event:{type:'approve',orderId,entitlementId:row.entitlement,cents:row.cents}})
  const issues=[]
  if (observed.disputed!==false) issues.push({charge:plan.charge,reason:'charge-disputed'})
  for (const row of observed.refunds) {
    const expected=approved.get(row.refund)
    const {refund,cents,state}=row
    assert.equal(row.currency,plan.currency)
    if (!expected) issues.push({refund,reason:'refund-without-approval'})
    if (state!=='succeeded') {
      issues.push({refund,reason:state})
      continue
    }
    const entitlementId=expected?.entitlement??'unapproved:'+refund
    const deliveryId=refund
    if (expected) trace.push({event:{type:'deliver',orderId,entitlementId,deliveryId}})
    trace.push({event:{type:'commit',orderId,entitlementId,deliveryId},effect:{orderId,entitlementId,cents}})
    if (expected) trace.push({event:{type:'ack',deliveryId}})
  }
  for (const row of plan.approved)
    if (!byRefund.has(row.refund)) issues.push({refund:row.refund,reason:'missing'})
  const oracle=auditTrace(trace)
  return {status:issues.length===0 && oracle.status==='passed'?'matched':'held',issues,oracle}
}

export class SandboxLedger {
  #db

  constructor(path,{readOnly=false}={}) {
    this.#db=new DatabaseSync(path,{readOnly,timeout:3000})
    if (!readOnly) this.#db.exec(`
      CREATE TABLE IF NOT EXISTS sandbox_events (
        id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, record TEXT NOT NULL, received_at TEXT NOT NULL
      ) STRICT;
      CREATE INDEX IF NOT EXISTS sandbox_events_by_charge ON sandbox_events (json_extract(record,'$.charge'));
      CREATE TABLE IF NOT EXISTS sandbox_reconciliations (
        digest TEXT PRIMARY KEY, charge TEXT NOT NULL, report TEXT NOT NULL, observed_at TEXT NOT NULL
      ) STRICT;
    `)
  }

  close() { this.#db.close() }

  ingest(record) {
    const digest=fingerprint(record)
    const {changes}=this.#db.prepare('INSERT INTO sandbox_events VALUES (?,?,?,?) ON CONFLICT(id) DO NOTHING')
      .run(record.id,digest,canonical(record),new Date().toISOString())
    const saved=this.#db.prepare('SELECT fingerprint FROM sandbox_events WHERE id=?').get(record.id)
    assert.equal(saved.fingerprint,digest,'Conflicting webhook event identifier')
    return {accepted:true,duplicate:changes===0,id:record.id}
  }

  save(plan,observed,{mode='synthetic-test'}={}) {
    assert.ok(['stripe-sandbox-api','synthetic-test'].includes(mode),'Unknown reconciliation source')
    const verification=reconcile(plan,observed)
    const refundIds=new Set(observed.refunds.map(row=>row.refund))
    const webhookRefunds=this.#db.prepare(`
      SELECT DISTINCT json_extract(record,'$.refund') AS refund FROM sandbox_events
      WHERE json_extract(record,'$.charge')=? ORDER BY refund
    `).all(plan.charge)
    const missing=webhookRefunds.filter(row=>!refundIds.has(row.refund))
      .map(row=>({...row,reason:'webhook-refund-missing-from-snapshot'}))
    const result={...verification,status:missing.length?'held':verification.status,
      issues:[...verification.issues,...missing]}
    const summary={plan,observed,result,mode}
    const digest=fingerprint(summary)
    this.#db.prepare('INSERT INTO sandbox_reconciliations VALUES (?,?,?,?) ON CONFLICT(digest) DO NOTHING')
      .run(digest,plan.charge,canonical(summary),new Date().toISOString())
    const {observed_at:observedAt}=this.#db.prepare('SELECT observed_at FROM sandbox_reconciliations WHERE digest=?').get(digest)
    return {digest,observedAt,...result}
  }

  dashboard() {
    const events=this.#db.prepare(`SELECT record,received_at AS receivedAt
      FROM sandbox_events ORDER BY rowid DESC LIMIT 50`).all()
    const reviews=this.#db.prepare(`SELECT digest,charge,report,observed_at AS observedAt
      FROM sandbox_reconciliations ORDER BY rowid DESC LIMIT 30`).all()
    return {counts:this.counts(),events:events.map(({record,receivedAt})=>({...JSON.parse(record),receivedAt})),
      reconciliations:reviews.map(({digest,charge,report,observedAt})=>{
        const {result,observed,mode='unrecorded'}=JSON.parse(report)
        return {digest,charge,observedAt,mode,status:result.status,oracle:result.oracle.status,
          issues:result.issues,refunds:observed.refunds,capture:observed.capture,currency:observed.currency}
      })}
  }

  counts() {
    return this.#db.prepare('SELECT (SELECT count(*) FROM sandbox_events) AS events, (SELECT count(*) FROM sandbox_reconciliations) AS reconciliations').get()
  }
}
