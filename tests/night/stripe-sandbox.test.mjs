import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readSandboxCharge, stripeSandbox } from '../../apps/payments/sandbox/stripe.mjs'
import { SandboxLedger, validatePlan } from '../../apps/payments/sandbox/ledger.mjs'
import { sandboxWebhook } from '../../apps/payments/sandbox/webhook.mjs'

const sandboxKey='sk_test_0000000000000000'
const webhookSecret='whsec_synthetic_test_key'
const charge='ch_Sandbox123456'
const plan=validatePlan({charge,order:'order-1',currency:'usd',capture:500,approved:[
  {entitlement:'refund-A',cents:300,refund:'re_SandboxFirst'},
  {entitlement:'refund-B',cents:100,refund:'re_SandboxSecond'},
]})
const row=(i,amount,status='succeeded')=>({object:'refund',id:plan.approved[i].refund,charge,amount,currency:'usd',status})
const captured={id:charge,livemode:false,captured:true,currency:'usd',amount_captured:500,amount_refunded:400,disputed:false}

function ledgerPath(t) {
  const dir=mkdtempSync(join(tmpdir(),'proofshift-stripe-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return join(dir,'sandbox.sqlite')
}

test('Stripe SDK verifies raw sandbox webhooks and the ledger deduplicates event IDs',async t=>{
  const path=ledgerPath(t)
  const ledger=new SandboxLedger(path)
  const client=stripeSandbox(sandboxKey)
  const server=createServer(sandboxWebhook(client,webhookSecret,ledger))
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(async()=>{
    server.closeAllConnections()
    await new Promise(resolve=>server.close(resolve))
    ledger.close()
  })
  const event={id:'evt_Sandbox123456',type:'refund.updated',created:1700000000,livemode:false,data:{object:row(0,300)}}
  const payload=JSON.stringify(event)
  const url='http://127.0.0.1:'+server.address().port+'/stripe/sandbox'
  const send=(body,signature=client.webhooks.generateTestHeaderString({payload:body,secret:webhookSecret}))=>
    fetch(url,{method:'POST',headers:{'Stripe-Signature':signature},body})
  const signed=client.webhooks.generateTestHeaderString({payload,secret:webhookSecret})
  assert.equal((await send(payload+' ',signed)).status,400)
  assert.equal((await send(JSON.stringify({...event,livemode:true}))).status,400)
  assert.deepEqual(await (await send(payload)).json(),{accepted:true,duplicate:false,id:event.id})
  assert.deepEqual(await (await send(payload)).json(),{accepted:true,duplicate:true,id:event.id})
  assert.equal((await send(JSON.stringify({...event,type:'refund.created'}))).status,503)
  assert.equal(ledger.counts().events,1)
  const linkedPlan={...plan,approved:[plan.approved[1]]}
  const reconciled=ledger.save(linkedPlan,{charge,currency:'usd',capture:500,disputed:false,
    refunds:[{refund:plan.approved[1].refund,cents:100,state:'succeeded',currency:'usd'}]})
  assert.equal(reconciled.oracle.status,'passed')
  assert.equal(reconciled.status,'held')
  assert.equal(reconciled.issues[0].reason,'webhook-refund-missing-from-snapshot')
  assert.throws(()=>stripeSandbox('sk_live_0000000000000000'),/sandbox key/)
})

test('captured amount, partial refunds and failed refunds reconcile through the independent oracle',async t=>{
  const path=ledgerPath(t)
  const ledger=new SandboxLedger(path)
  const provider=(capture,refunds)=>({
    charges:{retrieve:async id=>{assert.equal(id,charge);return capture}},
    refunds:{list:async ({charge:id})=>{assert.equal(id,charge);return {has_more:false,data:refunds}}},
  })
  const observed=await readSandboxCharge(provider(captured,[row(0,300),row(1,100)]),charge)
  const receipt=ledger.save(plan,observed)
  assert.equal(receipt.status,'matched')
  assert.equal(receipt.oracle.status,'passed')
  const failed=await readSandboxCharge(provider({...captured,amount_refunded:300},[row(0,300),row(1,100,'failed')]),charge)
  assert.equal(ledger.save(plan,failed).status,'held')
  const misallocated=await readSandboxCharge(provider(captured,[row(0,200),row(1,200)]),charge)
  assert.equal(ledger.save(plan,misallocated).oracle.violation.reason,'amount')
  const duplicate={...row(0,100),id:'re_SandboxThird'}
  const unapproved=await readSandboxCharge(provider({...captured,amount_refunded:500},[row(0,300),row(1,100),duplicate]),charge)
  assert.equal(ledger.save(plan,unapproved).oracle.violation.reason,'unapproved')
  assert.equal(ledger.save(plan,{...observed,disputed:true}).status,'held')
  await assert.rejects(readSandboxCharge(provider({...captured,livemode:true},[]),charge),/Non-sandbox/)
  await assert.rejects(readSandboxCharge(provider(captured,[row(0,300)]),charge),/disagree/)
  ledger.close()
  const reopened=new SandboxLedger(path)
  try {
    assert.deepEqual(reopened.save(plan,observed),receipt)
    assert.equal(reopened.counts().reconciliations,5)
  } finally { reopened.close() }
})
