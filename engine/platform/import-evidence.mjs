import assert from 'node:assert/strict'
import { join } from 'node:path'
import { reader } from '../files.mjs'
import { graphFor } from '../evidence-graph.mjs'
import { readRun } from '../projection.mjs'
import { audit, initial } from '../frontier.mjs'
import { omegaWorkerMode, verifyWorkerCampaign } from '../worker-campaign.mjs'
import { git } from '../release.mjs'
import { published, reconcileLog } from '../../scripts/evidence.mjs'

export function loadLocalEvidence(root,id) {
  const run=readRun(id,root)
  assert.ok(run?.integrity==='verified' && run.state==='closed','Run evidence has not verified')
  const base=run.kind==='repair'?join('.proofshift','repairs'):join('runs','local')
  const {source}=reader(join(root,base,id)).read('release.json').manifest
  assert.equal(source.commit,run.start.revision,'Release does not match the saved run')
  assert.match(source.commit,/^[a-f0-9]{40}$/)
  assert.equal(git('-C',root,'rev-parse',source.commit+'^{tree}'),source.tree,'Saved tree does not match Git')
  const graph=graphFor(run)
  addOperationalFacts(graph,run)
  return {...graph,scope:'verified local run',observedAt:new Date(run.result.closedAt??run.result.at).toISOString()}
}

// Import only validated scalars. Leave arbitrary provider output and patches
// in the saved run, where a reviewer can inspect the original artifacts.
function addOperationalFacts(graph,run) {
  const {id,kind,result,main,gates}=run
  const {revision,nodes,edges}=graph
  for (const entry of run.timeline??[]) {
    if (!Number.isSafeInteger(entry.line) || !entry.at) continue
    const node=nodes.find(node=>node.id==='event-'+entry.line)
    if (!node) continue
    if (/failed|lost|rejected|duplicate|interrupt/.test(entry.event)) node.type='failure'
    else if (/resume|recover|checkpoint/.test(entry.event)) node.type='recovery'
  }
  function fact(factId,type,text,reference) {
    nodes.push({id:factId,revision,type,text,reference})
    edges.push({from:id,to:factId,relation:'records'})
  }
  if (kind==='repair') {
    if (run.ledger) {
      fact('refund-investigation','investigation',
        'Refund investigation reproduced duplicate delivery and independently replayed the saved repair.','witness.json + verified.json')
      if (nodes.some(node=>node.id==='refund-ledger')) {
        fact('family-duplicate-refund','failure-family','Duplicate refund after a lost acknowledgement','witness.json + verified.json')
        edges.push({from:'refund-ledger',to:'family-duplicate-refund',relation:'observed-failure-family'})
      }
    }
    fact('repair-outcome','verification','Independent refund replay completed with a local pass. Candidate Sonar verdict pending.','verified.json + result.json')
    for (const [slot,filename] of [['key','key.mjs'],['test','retry.test.json']]) {
      const hash=run.edits[slot]?.hash
      if (/^[a-f0-9]{64}$/.test(hash)) fact('patch-'+slot,'patch','Accepted Tirion artifact '+filename+' at digest '+hash,filename+'.receipt')
    }
    if (nodes.some(node=>node.id==='patch-key') && nodes.some(node=>node.id==='patch-test')) {
      edges.push({from:'patch-key',to:'patch-test',relation:'tested-by'})
      edges.push({from:'patch-test',to:'repair-outcome',relation:'verified-by'})
    }
  } else {
    fact('qualified-outcome','verification',result.checked+' simulated histories across '+result.rounds+' qualified campaigns','result.json')
  }
  const gate=kind==='repair'?main:gates?.main
  if (gate?.decision==='passed' && /^[a-f0-9]{40}$/.test(gate.sha)) {
    const reference=kind==='repair'?'main.json':'final-gates.json'
    fact('main-sonar','gate','Recorded Sonar pass for starting main revision '+gate.sha,reference)
  }
}

export function loadPublishedEvidence(root) {
  const records=published(root)
  const {id,revision,checked,rounds}=reconcileLog(...records)
  const [,events,result]=records
  const nodes=[
    {id,revision,type:'run',text:'Published qualification extract reconciled',reference:'start.json'},
    {id:revision,revision,type:'revision',text:'Pinned source revision',reference:'start.json'},
    {id:'qualification-result',revision,type:'verification',
      text:checked+' simulated refund histories across '+rounds+' campaigns',reference:'result.json'},
  ]
  const edges=[{from:id,to:revision,relation:'pinned-to'},
    {from:id,to:'qualification-result',relation:'records'}]
  for (const [line,event] of events.entries()) {
    if (event.event!=='campaign.completed') continue
    const campaign='campaign-'+event.id
    nodes.push({id:campaign,revision,type:'campaign',
      text:event.family+' campaign completed '+event.histories+' simulated histories at '+event.at,
      reference:'events.jsonl#L'+(line+1)})
    edges.push({from:id,to:campaign,relation:'records'})
  }
  return {run:id,revision,scope:'reconciled public extract',observedAt:new Date(result.at).toISOString(),nodes,edges}
}

export function loadWorkerEvidence(root,id) {
  assert.match(id,/^smoke-[A-Za-z0-9]{6}$/)
  const archive=reader(join(root,'.proofshift','partition-workers',id))
  const {source:revision,release,lanes,mode}=archive.read('start.json')
  assert.match(revision,/^[a-f0-9]{40}$/)
  assert.match(release,/^[a-f0-9]{64}$/)
  assert.ok([2,3,4].includes(lanes),'Unexpected worker trial width')
  assert.match(git('-C',root,'rev-parse',revision+'^{tree}'),/^[a-f0-9]{40}$/)
  assert.ok(mode===undefined || mode===omegaWorkerMode,'Unknown worker workflow')
  const ctx={id,release,width:lanes}
  const omega=mode===omegaWorkerMode
  const summary=omega?verifyWorkerCampaign(archive,ctx):audit(archive,ctx,initial('boundary'),'boundary')
  assert.deepEqual(archive.read('result.json'),{id,source:revision,release,lanes,...(omega?{mode}:{}),...summary})
  const events=(omega?archive.child('campaign-0'):archive).events()
  const prefix=omega?'campaign-0/':''
  const lastCommit=events.findLast(event=>event.event==='partition.committed')
  const observedAt=new Date(lastCommit.at).toISOString()
  const nodes=[
    {id,revision,type:'run',text:summary.histories+' simulated refund histories across '+summary.count+' verified worker partitions',
      reference:'result.json'},
    {id:revision,revision,type:'revision',text:'Pinned local worker rehearsal revision',reference:'start.json'},
  ]
  const edges=[{from:id,to:revision,relation:'pinned-to'}]
  if (omega) {
    nodes.push({id:'omega-campaign',revision,type:'campaign',
      text:'Omega completed one refund campaign using the local routing policy',reference:'campaign-0/checkpoint.json'})
    edges.push({from:id,to:'omega-campaign',relation:'records'})
  }
  const assignments=new Map()
  for (const [i,event] of events.entries()) {
    if (!['worker.assigned','worker.registered','worker.lost','worker.verified','partition.committed'].includes(event.event)) continue
    assert.ok(Number.isSafeInteger(event.part) && event.part>=0 && event.part<summary.count)
    const key='event-'+(i+1)
    const pid=Number.isSafeInteger(event.workerPid)?event.workerPid:assignments.get(event.part)?.pid
    const worker=pid>0?' worker-'+pid:''
    const type=event.event==='worker.lost'?'failure':event.event==='partition.committed'?'verification':'worker'
    nodes.push({id:key,revision,type,
      text:event.event.replaceAll('.',' ')+' for partition '+event.part+worker,reference:prefix+'events.jsonl#L'+(i+1)})
    edges.push({from:id,to:key,relation:'records'})
    const prior=assignments.get(event.part)
    if (prior) edges.push({from:prior.key,to:key,relation:'partition-history'})
    if (event.event==='worker.assigned') assignments.set(event.part,{key,pid})
  }
  return {run:id,revision,scope:'verified worker rehearsal',observedAt,nodes,edges}
}
