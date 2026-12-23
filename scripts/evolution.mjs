import assert from 'node:assert/strict'
import { createPrivateKey, generateKeyPairSync } from 'node:crypto'
import { lstatSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { EvolutionStore } from '../engine/evolution/control.mjs'
import { checkHoldout, evaluatorIdentity, family, protocol } from '../engine/evolution/evaluate.mjs'
import { workerEvidenceFor } from '../engine/platform/release-evidence.mjs'
import { signed } from '../engine/evolution/contracts.mjs'
import { directory } from '../engine/files.mjs'
import { fingerprint } from '../engine/identity.mjs'
import { git } from '../engine/release.mjs'
import { discover } from '../engine/witness.mjs'
import { refundKey as seed } from '../apps/payments/seed.mjs'

function privateText(file) {
  const stat = lstatSync(file)
  assert.ok(stat.isFile() && stat.nlink===1 && stat.size<=1000000,'Expected a private input file')
  if (process.platform!=='win32')
    assert.ok(stat.uid===process.getuid() && (stat.mode & 0o077)===0,'Private input must be readable only by its owner')
  return readFileSync(file,'utf8')
}

function generate(privatePath, publicPath) {
  const pair=generateKeyPairSync('ed25519')
  writeFileSync(privatePath,pair.privateKey.export({format:'pem',type:'pkcs8'}),{flag:'wx',mode:0o600})
  writeFileSync(publicPath,pair.publicKey.export({format:'pem',type:'spki'}),{flag:'wx',mode:0o600})
  return {generated:true}
}

function sourceRevision() {
  assert.equal(git('rev-parse','--show-prefix'), '', 'Use the repository root')
  git('diff','--quiet','HEAD','--')
  return git('rev-parse','HEAD')
}

function run(store, role, [a,b,c,d,e,f]) {
  switch(role){
    case 'init': return store.initialize({repository:a,environment:b,source:sourceRevision(),
      config:{priority:'same'},reviewer:c, publicKey:readFileSync(d,'utf8'),holdout:fingerprint(checkHoldout(JSON.parse(privateText(e))))})
    case 'status': return store.status()
    case 'audit': return store.audit()
    case 'evaluate-linked':
    case 'evaluate': {
      const state=store.status()
      const holdout=checkHoldout(JSON.parse(privateText(c)))
      const source=sourceRevision()
      const payload={schema:1,proposal:a,family,repository:state.repository,environment:state.environment,
        parent:state.head,source,config:{priority:b},
        holdout:fingerprint(holdout),protocol,evaluator:evaluatorIdentity()}
      if (role==='evaluate-linked') payload.support=workerEvidenceFor(process.cwd(),{run:d,snapshot:e},source)
      return store.evaluate(payload,holdout)
    }
    case 'evaluate-rollback': {
      const holdout=checkHoldout(JSON.parse(privateText(c)))
      return store.evaluateRollback({proposal:a,target:b,source:sourceRevision()},holdout)
    }
    case 'review-add': return store.addReviewer(a,readFileSync(b,'utf8'))
    case 'review-request': return store.requestReview({id:a,candidate:b,reviewer:c})
    case 'review-queue': return store.reviewQueue({after:a})
    case 'sign-review':
    case 'decide': {
      const payload=store.decisionInput({candidate:a,outcome:b,reviewer:c,id:d,rationale:f===undefined?undefined:privateText(f).trim()})
      const envelope=signed(payload,createPrivateKey(privateText(e)))
      return role==='sign-review'?envelope:store.decide(envelope)
    }
    case 'admit': return store.admit(a,b)
    case 'resume': return store.resume(a)
    case 'search': {
      const shift=store.resume(a)
      assert.equal(shift.source,sourceRevision(),'Checkout differs from the pinned shift')
      const result=discover(seed,shift.config.priority)
      return {shift:a,priority:result.priority,explored:result.explored,violation:result.failure.violation.reason}
    }
    case 'pause': case 'clear-pause': case 'revoke': return store.restrict(role,a)
    default: throw new Error('Unknown command')
  }
}

try {
  process.umask(0o077)
  const [role,...args] = process.argv.slice(2)
  const lengths={keygen:[2],init:[5],status:[0],audit:[0],evaluate:[3],'evaluate-linked':[5],'evaluate-rollback':[3],decide:[5,6],'sign-review':[6],'review-add':[2],'review-request':[3],'review-queue':[0,1],admit:[1,2],
    resume:[1],search:[1],pause:[0],'clear-pause':[0],revoke:[1]}
  assert.ok(Object.hasOwn(lengths,role) && lengths[role].includes(args.length),
    'See docs/LOCAL_EVOLUTION.md for commands and arguments')
  if (role==='keygen') console.log(JSON.stringify(generate(...args)))
  else {
    const root=directory('.proofshift/evolution',true)
    const file=join(root,'releases.sqlite')
    for (const path of [file,file+'-wal',file+'-shm']) {
      const stat=lstatSync(path,{throwIfNoEntry:false})
      assert.ok(!stat || (stat.isFile() && stat.nlink===1), 'Invalid database path')
    }
    const store=new EvolutionStore(file,Date.now,{verifyEvidence:(support,source)=>workerEvidenceFor(process.cwd(),support,source)})
    try { console.log(JSON.stringify(run(store,role,args),null,2)) }
    finally { store.close() }
  }
} catch (error) {
  // Assertion diffs may contain private inputs. Only emit the reason.
  console.error('Evolution held. Check the local setup, input, evaluation and release state.')
  process.exitCode=1
}
