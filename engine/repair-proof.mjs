import assert from 'node:assert/strict'
import { basename } from 'node:path'
import { createHash } from 'node:crypto'
import { refundKey as seed } from '../apps/payments/seed.mjs'
import { digest } from '../sponsors/tirion.mjs'
import { byCode, fingerprint } from './identity.mjs'
import { validateKey, checkSource, keyFile, testFile } from './artifacts.mjs'
import { discover } from './witness.mjs'
import { verify } from './verification.mjs'
import { expectedBatch } from './campaign.mjs'
import { assertRelease } from './release.mjs'
import { requireGate, time } from './gates.mjs'
import { validateCheckpoint } from './team.mjs'

const files=[keyFile,testFile]
export function taskFor(start) {
  return {id:start.id,release:start.release,seed:digest(new URL('../apps/payments/seed.mjs',import.meta.url)),
    owner:'omega:refund-repair',scope:files,maxAttempts:2,createdAt:start.at}
}
export function repairInput(start,main) {
  const signals=JSON.stringify({gate:main.gate.status,security:main.measures.vulnerabilities,
    contract:'exactly once per order and entitlement'})
  return {run:start.id,release:start.release,signals}
}
export function binding(state) {
  const {id,release}=state.read('start.json')
  return {id,release,witness:fingerprint(state.read('witness.json'))}
}
function one(events,name,file) {
  const matches=events.filter(e=>e.event===name && (!file || e.filename===file))
  assert.equal(matches.length,1,'Missing or ambiguous '+name)
  return matches[0]
}

function receipt(state,name,task,witness,events,manifest) {
  const saved=state.read(name+'.receipt')
  const source=state.text(name)
  const cents=witness.reduced.approved[0].cents
  checkSource(name,source,cents)
  const hash=createHash('sha256').update(source).digest('hex')
  assert.deepEqual(saved.binding,binding(state))
  assert.equal(saved.hash,hash)
  assert.equal(saved.source,source)
  assert.equal(saved.base,name===keyFile?task.seed:null)
  assert.equal(saved.cents,cents)
  assert.ok([1,2].includes(saved.attempt))
  assert.match(saved.session,/^sess_[a-zA-Z0-9_-]+$/)
  const accepted=one(events,'edit.accepted',name)
  assert.deepEqual([accepted.hash,accepted.session,accepted.attempt],[hash,saved.session,saved.attempt])
  const started=one(events.filter(e=>e.attempt===saved.attempt),'tirion.started',name)
  assert.equal(started.version,manifest.tirion.version)
  assert.equal(started.model,manifest.model.name)
  const finished=one(events.filter(e=>e.attempt===saved.attempt),'tirion.completed',name)
  assert.equal(finished.session,saved.session)
  assert.equal(finished.model,manifest.model.name)
  assert.ok(finished.exit===0 && finished.sandboxDegraded===false && finished.permissions.auto_approved===0)
  assert.ok(time(task.createdAt)<=time(started.at) && time(started.at)<=time(finished.at) && time(finished.at)<=time(accepted.at))
  return hash
}

// Reproduce the original search and validate any work already committed, even
// when Omega would skip its tool on resume. Never import a file from an archive.
export function inspectRepair(state,id,sequence,current,liveMain) {
  const release=state.read('release.json'), start=state.read('start.json'), main=state.read('main.json')
  assert.equal(basename(state.dir),id)
  assertRelease(release,current??release,start,id)
  const {manifest}=release
  assert.equal(manifest.target.kind,'repair')
  const task=state.read('task.json')
  assert.deepEqual(task,taskFor(start))
  requireGate(main,manifest.expectedMain,{from:time(start.at)})
  if (liveMain) {
    requireGate(liveMain,manifest.expectedMain)
    assert.deepEqual({...main,observedAt:liveMain.observedAt},liveMain,'Main evidence changed')
  }
  const input=repairInput(start,main)
  const journal=state.has('journal.json') ? state.text('journal.json').trimEnd().split('\n').map(line=>JSON.parse(line)) : []
  const events=state.events()
  if (manifest.schema===2) {
    const {name,provider}=manifest.model
    for (const row of events.filter(e=>['agent.request','tirion.started','tirion.completed'].includes(e.event))) {
      assert.equal(row.provider,provider,'Hosted provider changed')
      assert.equal(row.model,name,'Hosted model changed')
    }
  }
  const anchor=one(events,'sonar.main')
  assert.deepEqual([anchor.sha,anchor.analysis,anchor.run,anchor.release],[main.sha,main.analysis.key,id,start.release])
  assert.equal(anchor.gate,main.gate.status)
  assert.equal(anchor.issues,main.measures.vulnerabilities)
  assert.ok(!events.some(e=>e.event==='verification.failed' || e.event==='batch.failed'))
  const saved=state.has('checkpoint.json') ? validateCheckpoint(state.read('checkpoint.json'),input,sequence) : null
  if (saved) {
    assert.match(saved.id,/^workflow_checkpoint_.+/)
    const link=events.filter(e=>e.event==='omega.checkpoint').at(-1)
    assert.equal(link?.checkpoint,saved.id)
    assert.equal(link?.digest,fingerprint(saved))
    assert.deepEqual(link?.done,saved.completedNodeIds)
  }
  for (const row of journal) {
    assert.equal(row.taskId,'refund-repair')
    assert.match(row.input.lineage,/^workflow_lineage_.+/)
    assert.equal(row.input.lineage,saved?.state.toolJournalRunId)
  }
  const nodes=saved?.state.nodes
  if (manifest.schema===2 && nodes?.repair) {
    const roles=events.filter(e=>e.event==='agent.request').map(e=>e.role)
    assert.ok(roles.includes('cartographer') && roles.includes('investigator'),'Missing hosted decision')
  }
  const accepted=events.filter(e=>e.event==='edit.accepted')
  if (!nodes?.search) {
    assert.equal(accepted.length,0)
    for (const file of files) assert.ok(!state.has(file+'.receipt') && !state.has(file))
    assert.ok(!state.has('verified.json'))
    return {input}
  }
  const witness=state.read('witness.json')
  assert.deepEqual(witness,discover(seed,JSON.parse(nodes.plan.content).priority))
  assert.deepEqual(JSON.parse(nodes.search.content),witness.failure.effects)
  const present=files.filter(f=>state.has(f+'.receipt'))
  assert.deepEqual(present,files.slice(0,present.length))
  assert.equal(accepted.length,present.length)
  for (const f of files) assert.equal(state.has(f),present.includes(f))
  const hashes=present.map(f=>receipt(state,f,task,witness,events,manifest))
  if (!nodes.repair) {
    assert.ok(!state.has('verified.json'))
    return {input}
  }
  assert.equal(hashes.length,2)
  assert.deepEqual(JSON.parse(nodes.repair.content),hashes)
  const applied=journal.filter(row=>row.input.name==='repair' && row.status==='succeeded')
  assert.equal(applied.length,1)
  assert.deepEqual(JSON.parse(applied[0].result),hashes)
  assert.equal(new Set(accepted.map(e=>e.session)).size,2)
  if (state.has('verified.json') || nodes.verify) {
    const v=state.read('verified.json')
    assert.deepEqual(Object.keys(v).sort(byCode),['binding','extra','hashes','result'])
    assert.deepEqual(v.binding,binding(state))
    assert.deepEqual(v.hashes,hashes)
    assert.deepEqual(v.result,verify(validateKey(state.text(keyFile)),state.read(testFile),witness))
    assert.deepEqual(v.extra,expectedBatch('boundary',0))
    const starts=events.filter(e=>e.event==='verification.started')
    assert.ok(starts.length)
    for(const e of starts) assert.deepEqual(e.hashes,hashes)
    const passed=one(events,'verification.passed')
    for(const key of ['checked','reverted','rejected']) assert.equal(passed[key],v.result[key])
    assert.ok(time(starts.at(-1).at)<=time(passed.at))
    const batch=one(events,'batch.completed')
    assert.ok(time(passed.at)<=time(batch.at))
    for (const [key,value] of Object.entries(v.extra)) assert.deepEqual(batch[key],value)
    if (nodes.verify) assert.deepEqual(JSON.parse(nodes.verify.content),
      {checked:v.result.checked+v.extra.checked,status:'local-pass',sonar:'pending'})
  }
  return {input,hashes,main:main.sha,finished:saved.phase==='finished'}
}

export function closedRepair(state,id,sequence) {
  const proof=inspectRepair(state,id,sequence)
  const result=state.read('result.json')
  assert.deepEqual(Object.keys(result).sort(byCode),['binding','closedAt','sonar','status','verified'])
  assert.ok(proof.finished && !state.has('stop.json'))
  assert.deepEqual(result.verified,proof.hashes)
  assert.deepEqual(result.binding,binding(state))
  assert.equal(result.status,'local-pass')
  assert.equal(result.sonar,'pending')
  const events=state.events()
  assert.ok(time(result.closedAt)>=time(events.at(-1).at))
  assert.ok(time(result.closedAt)<=Date.now())
  assert.equal(events.at(-1).event,'worker.exit')
  assert.equal(events.at(-1).code,0)
  return {status:result.status,hashes:proof.hashes,main:proof.main}
}
