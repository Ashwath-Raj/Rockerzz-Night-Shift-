import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, statfsSync, existsSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
import { join } from 'node:path'
import { runTeam, role, model } from './team.mjs'
import { store } from './store.mjs'
import { runBatch, families, partitions } from './campaign.mjs'
import { verify } from './verification.mjs'
import { refundKey } from '../apps/payments/key.mjs'
import { verifyMain } from '../sponsors/sonar.mjs'
import { digest } from '../sponsors/tirion.mjs'

const hours = 6
const requiredMs = hours * 3600000
const mono = () => Number(process.hrtime.bigint() / 1000000n)
const power = '/sys/class/power_supply/ACAD/online'
const pluggedIn = () => !existsSync(power) || readFileSync(power,'utf8').trim() === '1'
const profiles = families.join(', ')
const testFile = 'apps/payments/retry.test.json'
const keyFile = 'apps/payments/key.mjs'
const counters = () => Object.fromEntries(families.map(k=>[k,0]))
const json = file => JSON.parse(readFileSync(file,'utf8'))

// One Omega graph per campaign. Only a verified and committed partition advances the frontier.
function campaign(state, progress, width) {
  const low = Math.min(...Object.values(progress.cursor))
  const open = families.filter(k=>progress.cursor[k]<partitions && progress.cursor[k] <= low+width)
  assert.ok(open.length)
  return [
    {id:'choose',role:role('cartographer','Prioritize one unopened refund campaign from the offered options. Return JSON.', 'family',open),
      prompt:'Counts by profile {{input.frontier}}. Follow-up suggested by investigator: {{input.next}}. shared tests local IDs across orders, split tests four partials, boundary tests delimiter collisions. Choose the highest-risk available family.'},
    {id:'audit',description:'Verify the next disjoint partition of the payment history space.',
      args:{plan:'{{nodes.choose.content}}'},execute:({plan})=>{
        const {family}=JSON.parse(plan)
        assert.ok(open.includes(family))
        const first=progress.cursor[family]
        let count=0
        let histories=0
        for (let part=first;part<Math.min(first+width,partitions);part++) {
          const key='part-'+part+'.json'
          if (!state.has(key)) {
            const result=runBatch(refundKey,family,part)
            state.save(key,result)
            state.log('partition.committed',{family,part,checked:result.checked})
          }
          const receipt=state.read(key)
          assert.equal(receipt.family,family)
          assert.equal(receipt.part,part)
          if (receipt.violation) throw new Error('Counterexample recorded')
          count++
          histories+=receipt.checked
        }
        return JSON.stringify({family,first,count,histories})
      }},
    {id:'review',role:role('investigator','Review the verified campaign. Recommend the next complementary risk as JSON.', 'family',families),
      prompt:'Completed {{nodes.audit.content}}. Choose a different family for follow-up: ' + profiles + '. Shared checks per-order IDs, split checks multiple partial refunds, boundary checks ambiguous identifiers.'},
  ]
}

async function cycle(root,progress,width) {
  const id=progress.rounds
  const state=store(root.path('campaign-'+id))
  const input={frontier:JSON.stringify(progress.cursor),next:progress.next}
  await runTeam(state,'refund-campaign-'+id,input,campaign(state,progress,width))
  const checkpoint=state.read('checkpoint.json')
  assert.equal(checkpoint.phase,'finished')
  const {audit,review}=checkpoint.state.nodes
  const {family,first,count,histories}=JSON.parse(audit.content)
  const next=JSON.parse(review.content).family
  assert.ok(families.includes(next))
  assert.equal(progress.cursor[family],first)
  assert.ok(count > 0 && histories > 0)
  const update={...progress,rounds:id+1,checked:progress.checked+histories,
    cursor:{...progress.cursor,[family]:first+count},next,
    last:{id,family,first,count,histories,next,finishedAt:new Date().toISOString()}}
  root.save('progress.json',update)
  root.log('campaign.completed',update.last)
  return update
}

function report(root, progress, result) {
  const lines=['# ProofShift morning report','',
    'Run status — '+result.status,'',
    'Pinned revision `'+result.revision+'`','',
    progress.checked.toLocaleString('en-US')+' completed histories over '+progress.rounds+' Omega campaigns.',
    'Elapsed seconds — '+Math.floor(result.elapsedMs/1000),'',
    '| Family | Completed partitions |','| --- | ---: |',
    ...families.map(name=>'| '+name+' | '+progress.cursor[name]+' |'),
    '', 'The run covers the modeled in-memory ledger and bounded retry grammar. No payments were sent.',
    'Developer review and a matching SonarQube result are required before merge.',
    '', '[Campaign events](events.jsonl) · [Frontier](progress.json) · [Run metadata](start.json)','']
  writeFileSync(root.path('report.md'),lines.join('\n'),{flush:true})
}

async function overnight(root,smoke) {
  if(root.has('result.json')) throw new Error('Run already closed')
  const identity = { model,key:digest(keyFile),test:digest(testFile) }
  const revision = smoke ? 'smoke' : json('release.json').revision
  const prior = root.has('start.json')
  const meta = prior ? root.read('start.json') : {identity,revision,at:new Date().toISOString(),clock:mono(),smoke}
  assert.deepEqual(meta.identity,identity)
  assert.equal(meta.revision,revision)
  if (!prior) root.save('start.json',meta)
  root.log(prior?'run.resumed':'run.started',meta)
  const begin=mono()
  const main=await verifyMain()
  root.save('main.json',main)
  assert.equal(main.decision,'passed')
  const test=verify(refundKey,json(testFile))
  root.log('preflight.passed',{checked:test.checked,main:main.sha,gate:main.gate.status})
  let progress = root.has('progress.json') ? root.read('progress.json') :
    {cursor:counters(),next:Number(main.measures.vulnerabilities)>0?'boundary':'shared',rounds:0,checked:0}
  let status = 'running'
  let retry=0
  while (status==='running') {
    if (!smoke && !pluggedIn()) {status='power-interrupted'; break}
    const disk=statfsSync(root.dir)
    if (disk.bavail*disk.bsize < 1500*1024*1024) {status='low-space';break}
    if (Object.values(progress.cursor).every(c=>c===partitions)) {status='exhausted';break}
    try {
      progress=await cycle(root,progress,smoke ? 1 : 6)
      retry=0
    } catch {
      root.log('campaign.retry',{round:progress.rounds,attempt:++retry})
      if (retry>=3) {status='held';break}
      await wait(retry*5000)
      continue
    }
    if (smoke && progress.rounds>=2) status='smoke-passed'
    if (!smoke && mono()-begin >= requiredMs+60000) status='window-complete'
    if (Math.abs(Date.now()-Date.parse(meta.at)-(mono()-meta.clock)) > 30000) status='clock-gap'
    if(progress.rounds%10===0) report(root,progress,{status,revision,elapsedMs:mono()-begin})
  }
  const result={status,revision,elapsedMs:mono()-begin,at:new Date().toISOString(),rounds:progress.rounds,
    checked:progress.checked,resumed:prior}
  root.save('result.json',result)
  root.log('run.closed',result)
  report(root,progress,result)
  if (!['smoke-passed','window-complete'].includes(status)) process.exitCode=1
}

const smoke = process.argv[2]==='smoke'
if (!smoke && !['qualify','resume'].includes(process.argv[2])) throw new Error('Choose smoke, qualify or resume')
mkdirSync('runs/local',{recursive:true})
const dir=smoke ? mkdtempSync('runs/local/smoke-') : 'runs/local/qualification'
const root=store(dir)
if (!smoke && root.has('start.json') && process.argv[2]!=='resume') throw new Error('Use explicit resume for interrupted run')
console.log('Evidence',join(process.cwd(),dir))
await overnight(root,smoke)
