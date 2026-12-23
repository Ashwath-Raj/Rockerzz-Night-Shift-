import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { generateKeyPairSync } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fingerprint } from '../../engine/identity.mjs'
import { EvolutionStore } from '../../engine/evolution/control.mjs'
import { signed } from '../../engine/evolution/contracts.mjs'
import { evaluatorIdentity, family, protocol } from '../../engine/evolution/evaluate.mjs'

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(),'proofshift-evolution-'))
  const file = join(dir,'controls.sqlite')
  let now = 1000000
  const clock = () => now
  const open = () => {
    const store = new EvolutionStore(file,clock)
    t.after(()=>store.close())
    return store
  }
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const store=open()
  const keys = generateKeyPairSync('ed25519')
  const holdout={schema:1,generation:'test-v1',budget:12,cases:[
    {family:'alpha',left:250,right:500},{family:'beta',left:120,right:240},
  ]}
  const source='a'.repeat(40)
  const params={repository:'owner/refunds',environment:'local-test',source,
    config:{priority:'same'},reviewer:'developer',publicKey:keys.publicKey.export({type:'spki',format:'pem'}),
    holdout:fingerprint(holdout)}
  const parent=store.initialize(params)
  const payload=proposal=>({schema:1,proposal,family,
    repository:params.repository,environment:params.environment,parent,source,config:{priority:'lost'},
    protocol,evaluator:evaluatorIdentity(),holdout:params.holdout})
  function evaluate(proposal) {
    const request=payload(proposal)
    return store.evaluate(request,holdout)
  }
  function decision(candidate,id='decision-one',outcome='approve') {
    const input=store.decisionInput({candidate,reviewer:'developer',id,outcome})
    return signed(input,keys.privateKey)
  }
  return {store,parent,payload,holdout,evaluate,decision,open,file,now,keys,advance:(ms=1000000)=>{now+=ms}}
}

test('approval waits for new admission and persists exactly once across connections',t=>{
  const {store,parent,evaluate,decision,open}=fixture(t)
  const initial=store.admit('existing')
  const first=evaluate('one')
  const other=evaluate('two')
  assert.equal(first.status,'passed')
  const envelope=decision(first.candidate)
  const competing=decision(other.candidate,'another')
  store.decide(envelope)
  store.decide(competing)
  assert.equal(store.status().head,parent)
  const second=open()
  const admitted=second.admit('fresh',envelope.payload.id)
  assert.equal(admitted.version,1)
  assert.equal(admitted.release,first.candidate)
  assert.deepEqual(store.admit('fresh',envelope.payload.id),admitted)
  assert.equal(store.resume('existing').release,initial.release)
  assert.equal(store.resume('existing').config.priority,'same')
  assert.equal(second.resume('fresh').config.priority,'lost')
  assert.throws(()=>second.admit('again',envelope.payload.id),/consumed/)
  assert.throws(()=>second.admit('competing',competing.payload.id),/Stale/)
})

test('modified decisions, foreign keys, rejections, and expiry fail closed',t=>{
  const {store,evaluate,decision,advance}=fixture(t)
  const {candidate}=evaluate('one')
  const approval=decision(candidate)
  assert.throws(()=>store.decide({...approval,payload:{...approval.payload,outcome:'reject'}}),/Invalid signature/)
  const foreign=signed(approval.payload,generateKeyPairSync('ed25519').privateKey)
  assert.throws(()=>store.decide(foreign),/Unexpected signing key/)
  store.decide(approval)
  const rejected=decision(candidate,'rejected','reject')
  store.decide(rejected)
  assert.throws(()=>store.admit('stopped',approval.payload.id),/rejected/)
  const other=decision(evaluate('two').candidate,'other')
  store.decide(other)
  advance()
  assert.throws(()=>store.admit('expired',other.payload.id),/expired/)
})

test('qualification-style history and budget are not replaced by an approval',t=>{
  const {store,parent,payload,evaluate,decision}=fixture(t)
  assert.throws(()=>store.reserve({...payload('wrong'),holdout:'b'.repeat(64)}),/not pinned/)
  store.reserve(payload('reserved'))
  assert.equal(store.reserve(payload('reserved')).state,'reserved')
  const accepted=decision(evaluate('one').candidate)
  store.decide(accepted)
  evaluate('two')
  assert.throws(()=>evaluate('four'),/budget exhausted/)
  store.restrict('pause')
  assert.throws(()=>store.admit('future',accepted.payload.id),/paused/)
  store.restrict('clear-pause')
  assert.throws(()=>store.admit('future',accepted.payload.id),/Stale/)
  assert.equal(store.status().head,parent)
  assert.throws(()=>store.resume('future'),/Unknown shift/)
  store.restrict('revoke','developer')
  assert.throws(()=>store.decide(decision(evaluate('two').candidate,'revoked')),/not authorized/)
})

test('concurrent admissions with two approvals for one parent advance the release once',async t=>{
  const {store,evaluate,decision,file,now} = fixture(t)
  const first = decision(evaluate('one').candidate,'first')
  const second = decision(evaluate('two').candidate,'second')
  store.decide(first)
  store.decide(second)
  const spawn = promisify(execFile)
  const module = new URL('../../engine/evolution/control.mjs',import.meta.url).href
  const code=`
    import { EvolutionStore } from ${JSON.stringify(module)}
    const [file,now,shift,decision] = process.argv.slice(1)
    const store = new EvolutionStore(file,()=>Number(now))
    try { console.log(JSON.stringify(store.admit(shift,decision))) }
    finally { store.close() }
  `
  const results = await Promise.allSettled(
    [first,second].map(({payload})=>spawn(process.execPath,[
      '--input-type=module','-e',code,file,String(now),'shift-'+payload.id,payload.id,
    ])),
  )
  const passed = results.filter(result=>result.status==='fulfilled')
  assert.equal(passed.length,1)
  const receipt = JSON.parse(passed[0].value.stdout)
  assert.equal(receipt.version,1)
  assert.equal(store.status().head,receipt.release)
  assert.equal(store.resume(receipt.shift).release,receipt.release)
})

test('queued review persists assignment and binds signed rationale to source and admission',t=>{
  const {store,parent,evaluate,decision,open,keys}=fixture(t)
  const {candidate,body}=evaluate('queued')
  const legacy=decision(candidate)
  const other=generateKeyPairSync('ed25519')
  store.addReviewer('other',other.publicKey.export({type:'spki',format:'pem'}))
  const assignment={id:'review-one',reviewer:'developer',candidate}
  const request=store.requestReview(assignment)
  assert.deepEqual(store.requestReview(assignment),request)
  assert.throws(()=>store.requestReview({...assignment,reviewer:'other'}),/Conflicting review request ID/)
  assert.throws(()=>store.decide(legacy),/requires signed rationale/)

  const fields={id:'queue-approved',outcome:'approve',reviewer:'developer',candidate,rationale:'Reviewed the exact replay and resource limits.'}
  assert.throws(()=>store.decisionInput({...fields,reviewer:'other'}),/assigned to another/)
  const payload=store.decisionInput(fields)
  assert.equal(payload.source,body.source)
  assert.equal(payload.evaluation,body.evaluation)
  assert.throws(()=>store.decide(signed({...payload,source:'f'.repeat(40)},keys.privateKey)),/source changed/)
  assert.throws(()=>store.decide(signed(payload,other.privateKey)),/Unexpected signing key/)
  const envelope=signed(payload,keys.privateKey)
  assert.throws(()=>store.decide({...envelope,payload:{...payload,rationale:'Modified after signing'}}),/Invalid signature/)
  assert.equal(store.decide(envelope),fields.id)
  assert.equal(store.decide(envelope),fields.id)

  const reopened=open()
  assert.equal(reopened.status().head,parent)
  assert.equal(reopened.reviewQueue()[0].state,'approve')
  assert.equal(reopened.reviewQueue()[0].decision.rationale,fields.rationale)
  assert.equal(reopened.reviewQueue()[0].canAdmit,true)
  assert.equal(reopened.admit('new-shift',fields.id).release,candidate)
  assert.equal(reopened.reviewQueue()[0].state,'activated')
  assert.equal(reopened.reviewQueue()[0].canAdmit,false)
})

test('queued revision request and revoked or expired approval prevent admission',t=>{
  const {store,evaluate,keys,advance}=fixture(t)
  function queue(proposal) {
    const {candidate}=evaluate(proposal)
    store.requestReview({id:'review-'+proposal,candidate,reviewer:'developer'})
    return (outcome,id=proposal)=>signed(store.decisionInput({id,candidate,outcome,
      reviewer:'developer',rationale:'Reviewed the recorded evidence.'}),keys.privateKey)
  }
  const one=queue('one')
  const two=queue('two')
  const three=queue('three')
  store.decide(one('approve'))
  store.decide(one('revise','revise-one'))
  assert.throws(()=>store.admit('blocked','one'),/needs revision/)
  assert.throws(()=>store.decide(one('approve','retry-one')),/Submit a new proposal/)
  assert.equal(store.reviewQueue()[0].state,'revise')
  store.decide(two('approve'))
  advance()
  assert.equal(store.reviewQueue()[1].canAdmit,false)
  assert.throws(()=>store.admit('expired','two'),/expired/)
  store.decide(three('approve'))
  store.restrict('revoke','developer')
  assert.equal(store.reviewQueue()[2].canAdmit,false)
  assert.throws(()=>store.admit('revoked','three'),/Stale/)
})

test('rollback needs paired evidence and signed review and activates a new version',t=>{
  const {store,parent,holdout,evaluate,decision,open,keys}=fixture(t)
  const initial=store.admit('old')
  const forward=evaluate('forward')
  store.decide(decision(forward.candidate,'forward-decision'))
  store.admit('forward-shift','forward-decision')

  const args={proposal:'restore',target:parent,source:forward.body.source}
  assert.throws(()=>store.evaluateRollback({...args,target:forward.candidate},holdout),/prior activated/)
  assert.throws(()=>store.evaluateRollback({...args,source:'b'.repeat(40)},holdout),/reuse the active source/)
  const invalid={...holdout,cases:[{family:'bad',left:0,right:250}]}
  assert.throws(()=>store.evaluateRollback(args,invalid),/Holdout is not pinned/)
  const rollback=store.evaluateRollback(args,holdout)
  assert.equal(rollback.status,'passed')
  assert.equal(rollback.body.rollback,parent)
  assert.equal(rollback.body.parent,forward.candidate)
  assert.ok(rollback.cases.every(row=>row.candidate.passed))
  assert.throws(()=>decision(rollback.candidate),/requires an assigned review/)
  store.requestReview({id:'restore-review',candidate:rollback.candidate,reviewer:'developer'})
  const payload=store.decisionInput({candidate:rollback.candidate,reviewer:'developer',outcome:'approve',id:'rollback',
    rationale:'Restore the exact prior configuration after paired verification.'})
  store.decide(signed(payload,keys.privateKey))
  assert.equal(store.status().head,forward.candidate)
  const reopened=open()
  const restored=reopened.admit('restored','rollback')
  assert.equal(restored.release,rollback.candidate)
  assert.equal(restored.version,2)
  assert.equal(reopened.resume('restored').config.priority,'same')
  assert.equal(reopened.resume('forward-shift').config.priority,'lost')
  assert.equal(reopened.resume('old').release,initial.release)
  assert.deepEqual(store.admit('restored','rollback'),restored)
})
