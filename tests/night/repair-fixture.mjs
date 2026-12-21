import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { verify } from '../../engine/verification.mjs'
import { discover } from '../../engine/witness.mjs'
import { refundKey as seed } from '../../apps/payments/seed.mjs'
import { refundKey } from '../../apps/payments/key.mjs'
import { expectedBatch } from '../../engine/campaign.mjs'
import { digest } from '../../sponsors/tirion.mjs'
import { taskFor, repairInput, binding } from '../../engine/repair-proof.mjs'
import { fingerprint } from '../../engine/identity.mjs'
import { reader } from '../../engine/files.mjs'
import { fixtureRelease } from './evidence-fixtures.mjs'

// Test-only adaptation of the public drill. The original source bytes, main
// receipt and Omega graph are real. Additional binding fields are simulated.
export function repairFixture(root,id='repair-Test01',resume=false) {
  const dir=join(root,'.proofshift','repairs',id)
  mkdirSync(dir,{recursive:true})
  const state=reader(dir)
  const text=f=>readFileSync('runs/milestone/'+f,'utf8')
  const raw=(f,s)=>writeFileSync(join(dir,f),s)
  const save=(f,v)=>raw(f,JSON.stringify(v))
  const update=(f,change)=>{const obj=state.read(f); change(obj);save(f,obj)}
  const release=fixtureRelease({kind:'repair'})
  const main=JSON.parse(text('main.json'))
  const start={id,at:'2026-12-20T17:11:54.000Z',revision:release.manifest.source.commit,release:release.digest}
  const task=taskFor(start)
  const events=text('events.jsonl').trim().split('\n').map(l=>JSON.parse(l))
  const checkpoint=JSON.parse(text(resume?'before-kill.json':'checkpoint.json'))
  const witness=discover(seed,'lost')
  save('task.json',task)
  save('release.json',release)
  save('start.json',start)
  save('main.json',main)
  save('witness.json',witness)
  const bind=binding(state)
  const hashes=task.scope.map(filename=>{
    const file='apps/payments/'+filename
    const source=readFileSync(file,'utf8')
    const hash=digest(file)
    raw(filename,source)
    const {session}=events.find(e=>e.event==='tirion.completed'&&e.filename===filename)
    save(filename+'.receipt',{binding:bind,source,hash,session,cents:200,attempt:1,base:filename==='key.mjs'?task.seed:null})
    events.find(e=>e.event==='edit.accepted'&&e.filename===filename).session=session
    return hash
  })
  const input=repairInput(start,main)
  checkpoint.state.input=input
  checkpoint.state.nodes.input=input
  Object.assign(checkpoint.state.steps[0],{input,output:input})
  save('checkpoint.json',checkpoint)
  raw('journal.json',text('journal.jsonl').trim().split('\n').slice(0,resume?5:4).join('\n')+'\n')
  Object.assign(events[0],{run:id,release:start.release})
  if (resume) events.splice(events.findIndex(e=>e.signal==='SIGKILL')+1)
  Object.assign(events.filter(e=>e.event==='omega.checkpoint').at(-1),{checkpoint:checkpoint.id,digest:fingerprint(checkpoint)})
  if (!resume) {
    const extra=expectedBatch('boundary',0)
    const result=verify(refundKey,state.read('retry.test.json'),witness)
    Object.assign(events.find(e=>e.event==='batch.completed'),extra)
    save('verified.json',{binding:bind,hashes,result,extra})
    save('result.json',{binding:bind,verified:hashes,status:'local-pass',sonar:'pending',closedAt:'2026-12-20T17:12:43.000Z'})
  }
  raw('events.jsonl',events.map(e=>JSON.stringify(e)).join('\n')+'\n')
  return {dir,state,id,save,update,raw,release,main}
}
