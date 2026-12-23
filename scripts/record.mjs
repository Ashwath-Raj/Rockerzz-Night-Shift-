// A new, tool-only Omega workflow. The Tirion work is historical, the
// interruption and the verification are live. Never open a production run.
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { refundKey as seed } from '../apps/payments/seed.mjs'
import { refundKey } from '../apps/payments/key.mjs'
import regression from '../apps/payments/retry.test.json' with {type:'json'}
import { verify } from '../engine/verification.mjs'
import { approvals, replay } from '../engine/simulator.mjs'
import { expectedBatch, runBatch } from '../engine/campaign.mjs'
import { directory, reader } from '../engine/files.mjs'
import { checkpointLabel, fingerprint } from '../engine/identity.mjs'
import { store } from '../engine/store.mjs'
import { runTeam, validateCheckpoint } from '../engine/team.mjs'
import { digest } from '../sponsors/tirion.mjs'

const amount = result => result.effects.reduce((sum,e)=>sum+e.cents,0)
const count = n => n.toLocaleString('en-US')
const checkpoint = 'checkpoint.json'

function receipts() {
  const history = reader('runs/milestone')
  const events = history.events()
  const edits = events.filter(e=>e.event==='edit.accepted')
  const files = ['key.mjs','retry.test.json']
  assert.deepEqual(edits.map(e=>e.filename),files)
  const hashes = files.map(file=>digest('apps/payments/'+file))
  assert.deepEqual(edits.map(e=>e.hash),hashes)
  assert.deepEqual(JSON.parse(history.read('before-kill.json').state.nodes.repair.content),hashes)
  for (const edit of edits) {
    const completion = events.find(e=>e.event==='tirion.completed' &&
      e.filename===edit.filename && e.attempt===edit.attempt)
    assert.ok(completion?.exit===0 && completion.tools.successes>0)
    console.log('  Tirion archive ·',edit.filename,'· edit',edit.hash.slice(0,12))
  }
  return hashes
}

function checkRefund(state) {
  const history = {approved:approvals(),steps:[[0,'lost'],[0,'ack'],[1,'ack']]}
  const before = replay(history,seed)
  const after = replay(history,refundKey)
  assert.equal(before.violation?.reason,'duplicate')
  assert.equal(after.status,'passed')
  console.log('  Lost acknowledgement · retry A, then pay B')
  console.log('  Delivery ID          ·',amount(before),'cents · duplicate A')
  console.log('  Order + entitlement  ·',amount(after),'cents · A and B paid once')
  const {checked,reverted,rejected} = verify(refundKey,regression)
  console.log('  Passed',count(checked),'schedules · reverting the fix reproduces the duplicate')
  state.log('refund.checked',{checked,reverted,rejected})
  return JSON.stringify({checked,reverted,rejected})
}

async function boundary(state,input,resume) {
  if (!resume) {
    const saved = state.read(checkpoint)
    assert.deepEqual(saved.nextNodeIds,['boundary'])
    state.log('record.interruptible',{digest:fingerprint(saved)})
    console.log('\nOmega saved checkpoint',checkpointLabel(saved),'\nNext step · boundary checks')
    console.log('Press Ctrl+C now to stop the program. Then run')
    console.log('npm run record -- resume '+input.run)
    // Hold at the cut point so even a fast computer can be stopped on camera.
    // An unattended rehearsal times out. It never continues automatically.
    await new Promise(resolve=>setTimeout(resolve,90000))
    throw new Error('Interruption window expired')
  }
  const batch = runBatch(refundKey,'boundary',0)
  assert.deepEqual(batch,expectedBatch('boundary',0))
  state.log('boundary.checked',{checked:batch.checked})
  return JSON.stringify(batch)
}

function interrupted(state,input,sequence) {
  const saved = validateCheckpoint(state.read(checkpoint),input,sequence)
  const events = state.events()
  const cut = events.at(-1)
  assert.equal(cut.event,'record.interruptible')
  assert.equal(cut.digest,fingerprint(saved))
  assert.deepEqual(saved.nextNodeIds,['boundary'])
  assert.equal(events.filter(e=>e.event==='refund.checked').length,1)
  assert.ok(Number.isSafeInteger(cut.pid) && cut.pid>0)
  assert.throws(()=>process.kill(cut.pid,0),{code:'ESRCH'},'Stop the original process first')
  // Exactly one restart per recording. Keep a failed take for inspection.
  writeFileSync(state.path('resume.intent'),saved.id,{flag:'wx',flush:true})
  console.log('Restoring checkpoint',checkpointLabel(saved),'· same two edits · next step boundary')
  return saved
}

async function record(args) {
  const resume = args[0]==='resume'
  assert.ok(!args.length || (resume && args.length===2 && /^take-[a-zA-Z0-9]{6}$/.test(args[1])))
  const root = directory('.proofshift/recordings',true)
  const dir = resume ? directory(join(root,args[1])) : mkdtempSync(join(root,'take-'))
  const state = store(dir)
  assert.ok(!state.has('result.json'),'Recording already complete')
  console.log('\nProofShift ·',basename(dir),'· PID',process.pid,'· Omega tools, no inference')
  const input = {run:basename(dir),hashes:receipts()}
  const sequence = [
    {id:'refund',description:'Replay the retry and verify the repair.',args:{},
      execute:()=>checkRefund(state)},
    {id:'boundary',description:'Check refunds with ambiguous identifiers.',args:{},
      execute:()=>boundary(state,input,resume)},
  ]
  const prior = resume && interrupted(state,input,sequence)
  const output = await runTeam(state,'record-refund',input,sequence)
  assert.ok(prior)
  const final = validateCheckpoint(state.read(checkpoint),input,sequence)
  assert.equal(final.phase,'finished')
  assert.deepEqual(final.state.nodes.refund,prior.state.nodes.refund)
  const events = state.events()
  assert.deepEqual(events.filter(e=>e.event==='omega.resume').map(e=>e.id),[prior.id])
  assert.equal(events.filter(e=>e.event==='refund.checked').length,1)
  assert.equal(events.filter(e=>e.event==='boundary.checked').length,1)
  const batch = JSON.parse(output)
  assert.deepEqual(batch,expectedBatch('boundary',0))
  state.save('result.json',{...input,restored:prior.id,batch,kind:'recording'})
  console.log('\nPASS ·',input.run,'·',count(batch.checked),'new histories · no repeated refund step')
  console.log('Saved under .proofshift/recordings/'+input.run)
}

if (import.meta.main) {
  process.umask(0o077)
  try { await record(process.argv.slice(2)) }
  catch (error) {
    console.error('Recording held. Check the take ID, stop the first process and use an unchanged checkout.')
    if (error.message==='Recording already complete') console.error(error.message)
    process.exitCode=1
  }
}
