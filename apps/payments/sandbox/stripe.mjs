import assert from 'node:assert/strict'
import Stripe from 'stripe'

export const chargeId=/^ch_[A-Za-z0-9]{6,100}$/
export const refundId=/^re_[A-Za-z0-9]{6,100}$/
const refundState=new Set(['pending','requires_action','succeeded','failed','canceled'])
const refundEvents=new Set(['refund.created','refund.updated','refund.failed'])

export function stripeSandbox(key) {
  assert.match(key,/^(?:sk|rk)_test_[A-Za-z0-9_]{12,200}$/,'A Stripe sandbox key is required')
  return new Stripe(key,{timeout:5000,maxNetworkRetries:1,telemetry:false})
}

function chargeRef(value) {
  return typeof value==='string'?value:value?.id
}

function refundRecord(refund,charge) {
  assert.equal(refund?.object,'refund')
  assert.match(refund.id,refundId)
  assert.equal(chargeRef(refund.charge),charge)
  assert.match(refund.currency,/^[a-z]{3}$/)
  assert.ok(refundState.has(refund.status))
  assert.ok(Number.isSafeInteger(refund.amount) && refund.amount>0)
  return {refund:refund.id,charge,currency:refund.currency,cents:refund.amount,state:refund.status}
}

export function signedRefundEvent(client,raw,signature,secret) {
  assert.match(secret,/^whsec_[A-Za-z0-9_]{12,200}$/,'A dedicated webhook signing secret is required')
  const event=client.webhooks.constructEvent(raw,signature,secret,300)
  assert.equal(event.livemode,false,'Non-sandbox event refused')
  assert.equal(event.account,undefined,'Connected accounts are outside this sandbox ledger')
  assert.equal(event.context,undefined,'Organization event scope is unsupported')
  if (!refundEvents.has(event.type)) return null
  assert.match(event.id,/^evt_[A-Za-z0-9]{6,100}$/)
  assert.ok(Number.isSafeInteger(event.created))
  const charge=chargeRef(event.data?.object?.charge)
  assert.match(charge,chargeId)
  return {id:event.id,type:event.type,created:event.created,...refundRecord(event.data.object,charge)}
}

export async function readSandboxCharge(client,id) {
  assert.match(id,chargeId)
  const first=await client.charges.retrieve(id)
  assert.equal(first.id,id)
  assert.equal(first.livemode,false,'Non-sandbox charge refused')
  const listed=await client.refunds.list({charge:id,limit:100})
  assert.equal(listed.has_more,false,'Refund list exceeded the verified snapshot limit')
  const refunds=listed.data.map(row=>refundRecord(row,id))
  const last=await client.charges.retrieve(id)
  for (const field of ['id','livemode','captured','amount_captured','amount_refunded','currency','disputed'])
    assert.equal(last[field],first[field],'Charge changed during observation')
  assert.equal(first.captured,true)
  const settled=refunds.filter(row=>row.state==='succeeded').reduce((sum,row)=>sum+row.cents,0)
  assert.equal(settled,first.amount_refunded,'Charge balance and recorded refunds disagree')
  return {charge:id,currency:first.currency,capture:first.amount_captured,disputed:first.disputed,refunds}
}
