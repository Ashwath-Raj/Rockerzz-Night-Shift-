import assert from 'node:assert/strict'
import { join } from 'node:path'
import { reader } from '../files.mjs'
import { graphFor } from '../evidence-graph.mjs'
import { readRun } from '../projection.mjs'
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
  function fact(factId,type,text,reference) {
    nodes.push({id:factId,revision,type,text,reference})
    edges.push({from:id,to:factId,relation:'records'})
  }
  if (kind==='repair') {
    fact('repair-outcome','verification','Independent refund replay completed with a local pass. Candidate Sonar verdict pending.','verified.json + result.json')
    for (const [slot,filename] of [['key','key.mjs'],['test','retry.test.json']]) {
      const hash=run.edits[slot]?.hash
      if (/^[a-f0-9]{64}$/.test(hash)) fact('patch-'+slot,'patch','Accepted Tirion artifact '+filename+' at digest '+hash,filename+'.receipt')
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
