import assert from 'node:assert/strict'
import { lstatSync } from 'node:fs'
import { join } from 'node:path'
import { SandboxLedger } from '../../apps/payments/sandbox/ledger.mjs'
import { EvolutionStore } from '../evolution/control.mjs'
import { directory } from '../files.mjs'
import { allowedClient } from '../loopback.mjs'
import { requestRunStop } from '../stop-request.mjs'
import { sendJson, tokenStatus } from './http.mjs'
import { workerEvidenceFor } from './release-evidence.mjs'
import { workers } from './worker-view.mjs'

function localDatabase(root,folder,filename) {
  const parent=join(root,'.proofshift',folder)
  const path=join(parent,filename)
  if (!lstatSync(path,{throwIfNoEntry:false})) return null
  directory(parent)
  for (const name of [path,path+'-wal',path+'-shm',path+'-journal']) {
    const stat=lstatSync(name,{throwIfNoEntry:false})
    if (!stat) continue
    assert.ok(stat.isFile() && stat.nlink===1,'Invalid local database')
    if (process.platform!=='win32')
      assert.ok(stat.uid===process.getuid() && (stat.mode&0o077)===0,'Expected private local database')
  }
  return path
}

async function jsonBody(req) {
  assert.match(req.headers['content-type']??'',/^application\/json(?:$|;)/)
  let bytes=0
  const chunks=[]
  for await (const chunk of req) {
    bytes+=chunk.length
    assert.ok(bytes<=12288,'Request is too large')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function releaseAction(store,input) {
  const {action,id,candidate,reviewer,receipt,decision,shift,publicKey}=input
  switch (action) {
    case 'enroll':
      assert.ok(typeof publicKey==='string' && publicKey.length<=1024 &&
        publicKey.trim().startsWith('-----BEGIN PUBLIC KEY-----'),'An Ed25519 public key is required')
      return store.addReviewer(reviewer,publicKey)
    case 'assign': return store.requestReview({id,candidate,reviewer})
    case 'decide':
      assert.equal(receipt?.payload?.type,'proofshift.local.decision.v2','A queued signed review is required')
      return {decision:store.decide(receipt)}
    case 'admit': {
      assert.ok(typeof decision==='string' && decision.length,'A review decision is required')
      return store.admit(shift,decision,{queuedOnly:true})
    }
    case 'pause': case 'clear-pause': return store.restrict(action)
    case 'revoke': return store.restrict(action,reviewer)
    default: throw new Error('Unknown local operation')
  }
}

const routes=new Set(['/api/platform/workers','/api/platform/releases','/api/platform/payments','/api/platform/stop'])

export function runtimeHandler(root,{readToken=()=>process.env.PROOFSHIFT_PLATFORM_TOKEN,
  controlToken=()=>process.env.PROOFSHIFT_CONTROL_TOKEN}={}) {
  return async (req,res,next)=>{
    const route=new URL('http://local'+(req.url?.startsWith('/')?req.url:'/')).pathname
    if (!routes.has(route)) return next()
    if (!allowedClient(req)) return sendJson(res,403,{error:'Use the local loopback server.'})
    const read=req.method==='GET'
    const action=req.method==='POST' && (route==='/api/platform/releases' || route==='/api/platform/stop')
    if ((!read && !action) || (read && route==='/api/platform/stop'))
      return sendJson(res,405,{error:'Method unavailable.'})
    const control=action?controlToken():null
    const status=route==='/api/platform/workers'?200:tokenStatus(req,action?control:readToken())
    if (action && control && control===readToken()) return sendJson(res,503,{error:'Use a separate control token.'})
    if (status!==200) return sendJson(res,status,{error:status===503?'Set up the local access token.':'Enter the appropriate local token.'})

    let store
    try {
      if (route==='/api/platform/workers') return sendJson(res,200,{runs:workers(root)})
      const body=action?await jsonBody(req):null
      if (route==='/api/platform/stop')
        return sendJson(res,200,requestRunStop(root,body.kind,body.run))
      if (route==='/api/platform/payments') {
        const path=localDatabase(root,'stripe-sandbox','sandbox.sqlite')
        if (!path) return sendJson(res,200,{data:null})
        store=new SandboxLedger(path,{readOnly:true})
        return sendJson(res,200,{data:store.dashboard()})
      }
      const path=localDatabase(root,'evolution','releases.sqlite')
      if (!path) return sendJson(res,read?200:409,read?{data:null}:{error:'Initialize local evolution first.'})
      store=new EvolutionStore(path,Date.now,{readOnly:read,verifyEvidence:(support,source)=>workerEvidenceFor(root,support,source)})
      return sendJson(res,200,{data:read?store.dashboard():releaseAction(store,body)})
    } catch {
      if (!res.destroyed) sendJson(res,action?409:500,{error:action?
        'Operation held. Check the current run, candidate, eligibility and reviewer receipt.':
        'Local records could not be verified.'})
    } finally { store?.close() }
  }
}

export function runtimePlugin(root=process.cwd(),tokens) {
  const handler=runtimeHandler(root,tokens)
  return {name:'proofshift-local-runtime',configureServer:server=>{server.middlewares.use(handler)},
    configurePreviewServer:server=>{server.middlewares.use(handler)}}
}
