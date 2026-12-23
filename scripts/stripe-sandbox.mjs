import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { directory } from '../engine/files.mjs'
import { stripeSandbox, readSandboxCharge } from '../apps/payments/sandbox/stripe.mjs'
import { SandboxLedger, validatePlan } from '../apps/payments/sandbox/ledger.mjs'
import { sandboxWebhook } from '../apps/payments/sandbox/webhook.mjs'

function privateEntry(path,kind,optional=false) {
  const stat=lstatSync(path,{throwIfNoEntry:false})
  if (!stat && optional) return
  assert.ok(stat && (kind==='folder'?stat.isDirectory():stat.isFile() && stat.nlink===1),'Unsafe ledger path')
  if (process.platform!=='win32')
    assert.ok(stat.uid===process.getuid() && (stat.mode&0o077)===0,'Use private ledger files')
  return stat
}

function ledger() {
  const root=directory('.proofshift/stripe-sandbox',true)
  privateEntry(root,'folder')
  const file=join(root,'sandbox.sqlite')
  for (const suffix of ['','-wal','-shm','-journal']) privateEntry(file+suffix,'file',true)
  return new SandboxLedger(file)
}

async function run([command,value,extra]) {
  assert.equal(extra,undefined)
  assert.ok(['listen','reconcile','status'].includes(command),'Unknown sandbox command')
  const store=ledger()
  try {
    if (command==='status') return console.log(JSON.stringify(store.counts()))
    const stripe=stripeSandbox(process.env.STRIPE_SANDBOX_KEY)
    if (command==='reconcile') {
      const stat=privateEntry(value,'file')
      assert.ok(stat.size<=65536,'Approval plan is too large')
      const plan=validatePlan(JSON.parse(readFileSync(value,'utf8')))
      const observed=await readSandboxCharge(stripe,plan.charge)
      const summary=store.save(plan,observed,{mode:'stripe-sandbox-api'})
      console.log(JSON.stringify(summary,null,2))
      if (summary.status==='held') process.exitCode=1
      return
    }
    const secret=process.env.STRIPE_SANDBOX_WEBHOOK_SECRET
    assert.match(secret,/^whsec_[A-Za-z0-9_]{12,200}$/,'Configure the sandbox webhook secret')
    const port=value===undefined?4242:Number(value)
    assert.ok(Number.isInteger(port) && port>=1024 && port<=65535)
    const server=createServer(sandboxWebhook(stripe,secret,store))
    server.requestTimeout=5000
    await new Promise((resolve,reject)=>{
      server.once('error',reject)
      server.once('close',resolve)
      server.listen(port,'127.0.0.1',()=>console.log('Listening on http://127.0.0.1:'+port+'/stripe/sandbox'))
      process.once('SIGINT',()=>server.close())
      process.once('SIGTERM',()=>server.close())
    })
  } finally { store.close() }
}

process.umask(0o077)
try { await run(process.argv.slice(2)) }
catch {
  console.error('Stripe sandbox operation held. Check sandbox credentials, private files and provider response.')
  process.exitCode=1
}
