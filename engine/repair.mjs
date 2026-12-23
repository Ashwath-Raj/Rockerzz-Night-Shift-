import { checkpointLabel } from './identity.mjs'
import { apiKey, hosted } from '../sponsors/hosted.mjs'
import { safeErrors } from './redact.mjs'
import { writeFileSync, readFileSync, renameSync } from 'node:fs'
import { fork } from 'node:child_process'
import { once } from 'node:events'
import { basename, join } from 'node:path'
import assert from 'node:assert/strict'
import { refundKey } from '../apps/payments/seed.mjs'
import { verifyMain } from '../sponsors/sonar.mjs'
import { checkCloudConfig, digest } from '../sponsors/tirion.mjs'
import { discover } from './witness.mjs'
import { replay, faults, approvals } from './simulator.mjs'
import { runBatch } from './campaign.mjs'
import { verify } from './verification.mjs'
import { keyFile, testFile, checkSource, editFile, repairPrompt } from './artifacts.mjs'
import { store } from './store.mjs'
import { decision, model, role, runTeam } from './team.mjs'

const identities=['order+entitlement','delivery','amount']
import { reader, directory, recordPath } from './files.mjs'
import { assertRelease, buildRelease } from './release.mjs'
import { requireGate } from './gates.mjs'
import { withRun, workerIO } from './runs.mjs'
import { propose } from './proposal.mjs'
import { binding, closedRepair, inspectRepair, taskFor } from './repair-proof.mjs'
export const repairProof = (state,id) => closedRepair(state,id,steps(state,false))

const runId=/^repair-[a-zA-Z0-9]{6}$/
// The operator's stop file is outside every agent's tools. Check it before
// each new action: dispatch, a Tirion call and verification.
const held=state=>assert.ok(!state.has('stop.json'),'Operator stop requested. Holding.')

// The receipt binds the accepted bytes, their starting point and the Tirion
// session. On restart the file must still be those exact, valid bytes.
function persistedEdit(state, filename, diagnosis, cents, cloud) {
  const file = state.path(filename)
  const receipt = filename + '.receipt'
  if (state.has(receipt)) {
    const saved = state.read(receipt)
    const source = readFileSync(file,'utf8')
    assert.equal(saved.hash, digest(file), 'Receipt hash differs from file')
    assert.equal(saved.source, source, 'Receipt bytes differ from file')
    assert.equal(saved.cents, cents, 'Receipt amount differs from witness')
    checkSource(filename, source, cents)
    return saved.hash
  }
  for (let attempt=1; attempt<=2; attempt++) {
    const op = filename + '.' + attempt
    if (state.has(op+'.rejected')) continue
    if (state.has(op+'.intent')) throw new Error('Unresolved Tirion intent. Hold for reconciliation.')
    held(state)
    writeFileSync(state.path(op+'.intent'),new Date().toISOString(),{flag:'wx',flush:true})
    let edit
    try {
      edit = editFile({filename,prompt:repairPrompt(filename,diagnosis,cents,attempt>1),
        model:cloud ? hosted.name : model, cloud, attempt, cents, log:(event,detail)=>state.log(event,{filename,...detail})})
    } catch (err) {
      state.save(op+'.rejected', {reason:cloud ? 'Hosted edit or validation failed' : err.message.slice(-400)})
      state.log('edit.rejected',{filename,attempt})
      if (err.code==='HOSTED_EDIT_FAILED') {
        console.error('Tirion stopped. Check Gemini access, quota and sandbox availability.')
        throw err
      }
      continue
    }
    held(state)
    writeFileSync(file+'.tmp',edit.source,{flag:'wx',flush:true})
    renameSync(file+'.tmp',file)
    const hash = digest(file)
    const base = filename === keyFile ? digest('apps/payments/seed.mjs') : null
    state.save(receipt,{hash,attempt,session:edit.session,cents,base,source:edit.source,binding:binding(state)})
    state.log('edit.accepted',{filename,attempt,hash,session:edit.session})
    if (cloud) console.log('Tirion wrote',filename,'·',hash.slice(0,12))
    return hash
  }
  throw new Error('No acceptable Tirion output')
}

export function steps(state, drill, cloud = false) {
  return [
    {id:'plan',role:role('cartographer','Prioritize one fault for a refund committed before transport confirmation. Return JSON.', 'priority',faults),
      prompt:'Sonar and project snapshot {{input.signals}}. lost = acknowledgement lost with a new transport ID, same = retry retaining ID, crash = before posting. Choose which to explore first.'},
    {id:'search',description:'Enumerate valid histories, confirm the first duplicate and reduce it.',
      args:{plan:'{{nodes.plan.content}}'}, execute:({plan})=>{
        const witness=discover(refundKey,decision(plan,'priority',faults))
        state.save('witness.json',witness)
        state.log('duplicate.reproduced',{explored:witness.explored,priority:witness.priority,
          before:witness.original.steps.length,after:witness.reduced.steps.length,violation:witness.failure.violation})
        return JSON.stringify(witness.failure.effects)
      }},
    {id:'diagnose',role:role('investigator','Choose the stable business identity of a refund. Transport IDs change. An entitlement is unique only within its order. Return JSON.',
      'identity',identities),
      prompt:'The current handler keys by delivery ID. These posted effects must count once: {{nodes.search.content}}. Which identity is safe across orders and retries?'},
    {id:'repair',description:'Use Tirion to repair only the key function and add a regression case.',edit:true,
      args:{decision:'{{nodes.diagnose.content}}'}, execute:({decision:choice})=>{
        const proposed=decision(choice,'identity',identities)
        const profiles = new Map([
          ['delivery', event=>event.deliveryId],
          ['amount', event=>event.cents],
          ['order+entitlement', event=>JSON.stringify([event.orderId,event.entitlementId])],
        ])
        assert.ok(profiles.has(proposed))
        const probe = {approved:approvals(200,200,true),steps:[[0,'lost'],[0,'ack'],[1,'ack'],[2,'ack']]}
        const order=[proposed,...Array.from(profiles.keys()).filter(k=>k!==proposed)]
        const identity=order.find(name=>{
          const result=replay(probe,profiles.get(name))
          state.log('hypothesis.tested',{proposed,name,status:result.status,reason:result.violation?.reason})
          return result.status==='passed'
        })
        assert.ok(identity)
        const cents=state.read('witness.json').reduced.approved[0].cents
        state.log('repair.authorized',{identity,cents})
        const hashes=[keyFile,testFile].map(f=>persistedEdit(state,f,identity,cents,cloud))
        return JSON.stringify(hashes)
      }},
    {id:'verify',description:'Independently reject wrong fixes and replay the corrected worker.',
      args:{hashes:'{{nodes.repair.content}}'},execute: async ({hashes})=>{
        const files=[keyFile,testFile]
        assert.deepEqual(JSON.parse(hashes),files.map(f=>digest(state.path(f))))
        held(state)
        const witness=state.read('witness.json')
        for(const f of files) checkSource(f,readFileSync(state.path(f),'utf8'),witness.reduced.approved[0].cents)
        assert.equal(replay(witness.reduced,refundKey).violation.reason,'duplicate')
        if (state.has('verified.json')) {
          const prior=state.read('verified.json')
          assert.deepEqual(prior.hashes,JSON.parse(hashes))
          assert.deepEqual(prior.binding,binding(state))
          return JSON.stringify({checked:prior.result.checked+prior.extra.checked,status:'local-pass',sonar:'pending'})
        }
        state.log('verification.started',{hashes:JSON.parse(hashes)})
        if (drill==='record') {
          console.log('Omega saved checkpoint',checkpointLabel(state.read('checkpoint.json')),'· next step verify')
          console.log('Press Ctrl+C to interrupt the entire repair, then run')
          console.log('npm run cloud -- resume '+basename(state.dir))
          await new Promise(resolve=>setTimeout(resolve,90000))
          throw new Error('Interruption window expired')
        }
        if (drill) {
          process.send('verifying')
          await new Promise(resolve=>setTimeout(resolve,30000))
          throw new Error('Expected worker termination')
        }
        const { refundKey: candidate }=await import(state.path(keyFile))
        const result=verify(candidate,state.read(testFile),witness)
        const extra=runBatch(candidate,'boundary',0,{poll:()=>held(state)})
        held(state)
        assert.equal(extra.status,'passed')
        state.save('verified.json',{binding:binding(state),hashes:JSON.parse(hashes),result,extra})
        state.log('verification.passed',{checked:result.checked,reverted:result.reverted,rejected:result.rejected})
        state.log('batch.completed',extra)
        if (cloud) console.log('Verified',result.checked,'schedules and',extra.checked,'boundary histories')
        return JSON.stringify({checked:result.checked+extra.checked,status:'local-pass',sonar:'pending'})
      }},
  ]
}

async function prepare(state,id,resumed,cloud) {
  if (resumed) assert.equal(state.read('release.json').manifest.schema,cloud ? 2 : 1)
  const current=await buildRelease({kind:'repair'},cloud)
  const start=resumed ? state.read('start.json') :
    {id,release:current.digest,at:new Date().toISOString(),revision:current.manifest.source.commit}
  if (resumed) assertRelease(state.read('release.json'),current,start,id)
  const main=await verifyMain(current.manifest.expectedMain)
  requireGate(main,current.manifest.expectedMain)
  held(state)
  if (!resumed) {
    state.save('release.json',current)
    state.save('start.json',start)
    state.save('task.json',taskFor(start))
    state.save('main.json',main)
    state.log('sonar.main',{run:id,release:start.release,sha:main.sha,analysis:main.analysis.key,
      gate:main.gate.status,issues:main.measures.vulnerabilities})
  }
  inspectRepair(reader(state.dir),id,steps(state,false),current,main)
  return current
}

async function work(dir,drill,cloud) {
  const state=store(dir)
  held(state)
  assert.equal(state.read('release.json').manifest.schema,cloud ? 2 : 1)
  const sequence=steps(state,drill,cloud)
  const {input}=inspectRepair(reader(dir),basename(dir),sequence)
  await runTeam(state,'refund-repair',input,sequence,()=>held(state),cloud)
}

async function launch(dir,drill,fd,cloud) {
  const child=fork(import.meta.filename,[],{execArgv:[],stdio:workerIO(fd)})
  const ended=once(child,'exit')
  child.on('message',msg=>{ if (drill && msg==='verifying') child.kill('SIGKILL') })
  child.send({dir,drill,cloud})
  const [code,signal]=await ended
  const state=store(dir)
  state.log('worker.exit',{worker:child.pid,code,signal})
  held(state)
  if (drill===true) {
    assert.equal(signal,'SIGKILL')
    const saved=state.read('checkpoint.json')
    assert.deepEqual(saved.nextNodeIds,['verify'])
    state.save('before-kill.json',saved)
  } else assert.equal(code,0)
}

if (import.meta.main) safeErrors()
if (import.meta.main && process.send) {
  const [{dir,drill,cloud}]=await once(process,'message')
  await work(dir,drill,cloud)
} else if (import.meta.main) {
  process.umask(0o077)
  const base=join(process.cwd(),'.proofshift','repairs')
  const cloud=process.argv[2]==='--cloud'
  const args=process.argv.slice(cloud ? 3 : 2)
  const [command,id]=args
  const modes=cloud ? ['check','start','drill','record','resume'] : ['start','drill','resume','stop']
  assert.ok(modes.includes(command) && args.length===(['resume','stop'].includes(command) ? 2 : 1),'Invalid repair command')
  if (cloud) {
    if (command!=='resume') apiKey()
    console.log('Hosted Omega decisions and Tirion edits ·',hosted.name)
  }
  if (command==='check') {
    const {manifest}=await buildRelease({kind:'repair'},true)
    checkCloudConfig()
    const main=await verifyMain(manifest.expectedMain)
    requireGate(main,manifest.expectedMain)
    console.log('Main gate passed',main.sha,'·',manifest.tirion.version)
    console.log('Gemini key binding found. No model request sent. Access and quota remain untested.')
  } else if(command==='stop') {
    // Written by the operator outside the run lock, so it reaches a live run.
    assert.match(id ?? '',runId,'Give the repair ID to stop')
    const dir=join(base,id)
    directory(dir)
    writeFileSync(recordPath(dir,'stop.json'),JSON.stringify({at:new Date().toISOString(),by:'operator'}),{flag:'wx',flush:true})
    console.log('Stop recorded for',id,'- the worker halts before its next action')
  } else {
    if(command==='resume') assert.match(id ?? '',runId,'Give the repair ID to resume')
    await withRun(base,command==='resume' ? {mode:'resume',id} : {mode:'repair'},async (state,run,resumed,fd)=>{
      const dir=state.dir
      held(state)
      const current=await prepare(state,run,resumed,cloud)
      const prior=state.events().length
      const restoring=resumed && state.has('checkpoint.json') &&
        state.read('checkpoint.json').nextNodeIds[0]==='verify' && !state.has('verified.json')
      if (cloud && resumed && !restoring) apiKey()
      console.log('Private repair workspace',run)
      if (cloud && resumed && state.has('checkpoint.json')) {
        const saved=state.read('checkpoint.json')
        console.log('Restoring checkpoint',checkpointLabel(saved))
      }
      if(command==='drill') {
        await launch(dir,true,fd,cloud)
        assert.deepEqual(await prepare(state,run,true,cloud),current)
      }
      held(state)
      await launch(dir,command==='record' ? 'record' : false,fd,cloud)
      held(state)
      const final=await buildRelease({kind:'repair'},cloud)
      assert.deepEqual(final,current,'Repair release changed')
      const proof=inspectRepair(reader(dir),run,steps(state,false),current)
      assert.ok(proof.finished,'Incomplete repair')
      const events=state.events()
      assert.equal(events.filter(e=>e.event==='edit.accepted').length,2)
      assert.ok(state.has('verified.json'))
      if(command==='drill' || restoring) {
        const after=events.slice(restoring ? prior : events.findIndex(e=>e.signal==='SIGKILL')+1)
        assert.ok(after.some(e=>e.event==='omega.resume'))
        assert.ok(!after.some(e=>e.event==='tirion.started' || e.event==='agent.request'))
        assert.ok(after.some(e=>e.event==='batch.completed'))
        if (cloud) console.log('Recovery verified · two edits retained · no repeated agent or Tirion calls')
      }
      held(state)
      state.save('proposal.json',propose(dir))
      state.save('result.json',{binding:binding(state),status:'local-pass',sonar:'pending',verified:state.read('verified.json').hashes,closedAt:new Date().toISOString()})
      console.log('Verified locally. A matching SonarQube candidate check is still required.')
    })
  }
}
