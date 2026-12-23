import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runtimeHandler } from '../../engine/platform/runtime-api.mjs'
import { store } from '../../engine/store.mjs'
import { runPartitionPool } from '../../engine/partition-pool.mjs'
import { requestRunStop } from '../../engine/stop-request.mjs'

const readToken='proofshift-local-read-token-12345'
const controlToken='proofshift-separate-control-token-12345'

function sandbox(t) {
  const path=mkdtempSync(join(tmpdir(),'proofshift-runtime-'))
  t.after(()=>rmSync(path,{recursive:true,force:true}))
  return path
}

test('loopback runtime checks access and writes one durable stop outside the worker',async t=>{
  const root=sandbox(t)
  const id='smoke-Rtstop'
  const state=store(join(root,'.proofshift','partition-workers',id))
  state.save('start.json',{id,source:'c'.repeat(40),release:'d'.repeat(64),lanes:2})
  const handler=runtimeHandler(root,{readToken:()=>readToken,controlToken:()=>controlToken})
  const server=createServer((req,res)=>handler(req,res,()=>res.writeHead(404).end()))
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(async()=>{
    server.closeAllConnections()
    await new Promise(resolve=>server.close(resolve))
  })
  const base='http://127.0.0.1:'+server.address().port+'/api/platform/'
  const headers=token=>({Authorization:'Bearer '+token,'Content-Type':'application/json'})
  assert.equal((await fetch(base+'releases')).status,401)
  assert.deepEqual(await (await fetch(base+'payments',{headers:headers(readToken)})).json(),{data:null})
  const request=(token,extra={})=>fetch(base+'stop',{method:'POST',headers:{...headers(token),...extra},
    body:JSON.stringify({kind:'workers',run:id})})
  assert.equal((await request(readToken)).status,401)
  assert.equal((await request(controlToken,{Origin:'https://untrusted.invalid'})).status,403)
  assert.equal(state.has('stop.json'),false)
  assert.equal((await request(controlToken)).status,200)
  const stop=state.read('stop.json')
  assert.equal((await request(controlToken)).status,200)
  assert.deepEqual(state.read('stop.json'),stop)
  const {runs}=await (await fetch(base+'workers')).json()
  assert.equal(runs[0].cancelled,true)
  assert.equal(runs[0].partitions[0].phase,'stop requested')
  state.save('result.json',{id})
  assert.equal((await request(controlToken)).status,409)
})

test('an operator stop cancels active worker processes before verification or retry',async t=>{
  const root=sandbox(t)
  const id='smoke-Rtpool'
  const source='c'.repeat(40)
  const release='d'.repeat(64)
  const state=store(join(root,'.proofshift','partition-workers',id))
  state.save('start.json',{id,source,release,lanes:2})
  await assert.rejects(runPartitionPool(state,{run:id,release,round:0},'boundary',[0],{
    started(){ requestRunStop(root,'workers',id) },
    poll(){ assert.ok(!state.has('stop.json'),'Operator stop requested') },
  }),/Operator stop|lost its lease/)
  assert.equal(state.has('worker-part-0.json'),false)
  assert.equal(state.read('worker-attempt-0.json'),1)
})
