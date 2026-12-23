import assert from 'node:assert/strict'
import { readRun } from './projection.mjs'

const tokens = text => new Set(text.toLowerCase().match(/[a-z0-9]+/g) ?? [])

/**
 * One local run is the query scope. Exact revision and event references are
 * preserved. Fixture and partial records cannot become verified conclusions.
 */
export function graphFor(run) {
  assert.ok(run?.start?.revision, 'Run has no revision anchor')
  const {id,kind,integrity} = run
  const revision = run.start.revision
  const nodes = [
    {id, revision, type:'run', text:`${kind} ${run.state}. Evidence ${integrity}.`, reference:'start.json'},
    {id:revision, revision, type:'revision', text:'Pinned source revision', reference:'start.json'},
  ]
  const edges = [{from:id,to:revision,relation:'pinned-to'}]
  function add(node, owner=id, relation='records') {
    nodes.push({revision,...node})
    edges.push({from:owner,to:node.id,relation})
  }
  for (const event of run.timeline ?? []) {
    if (event.at===null || !Number.isSafeInteger(event.line)) continue
    add({id:`event-${event.line}`,type:'event',text:`${event.at} ${event.event.replaceAll('.', ' ')}`,
      reference:`events.jsonl:${event.line}`})
  }
  if (kind==='repair') {
    add({id:'candidate-review', type:'review',
      text:`Candidate quality gate ${run.result?.sonar ?? 'unavailable'}. Human review pending.`,
      reference:run.result ? 'result.json' : 'task.json'})
    if (integrity==='verified' && run.ledger) {
      const duplicate=run.ledger.steps.find(row=>row.duplicate)
      if (duplicate) add({id:'refund-ledger',type:'ledger',
        text:`Duplicate refund replay verified. Approved ${run.ledger.approved} cents. At duplicate, seed ${duplicate.before} cents and repair ${duplicate.after} cents.`,
        reference:'witness.json + verified.json'},revision,'verified-by')
    }
  }
  return {run:id,revision,integrity,nodes,edges}
}

export function searchEvidence(graph, query, limit = 8) {
  assert.equal(typeof query,'string')
  assert.ok(query.length>0 && query.length<=320,'Supply a short evidence query')
  assert.ok(Number.isSafeInteger(limit) && limit>=1 && limit<=20)
  const wanted=tokens(query)
  assert.ok(wanted.size>0,'Supply an evidence term')
  const exact=graph.nodes.find(node=>node.id===query)
  const ranked=graph.nodes.map(node=>{
    const terms=tokens(node.id+' '+node.type+' '+node.text)
    const score=Number(exact?.id===node.id)*100 + [...wanted].filter(term=>terms.has(term)).length
    return {node,score}
  }).filter(hit=>hit.score>0).sort((a,b)=>b.score-a.score)
  const matches=ranked.slice(0,limit).map(hit=>hit.node)
  const ids=new Set(matches.map(node=>node.id))
  const links=graph.edges.filter(edge=>ids.has(edge.from)||ids.has(edge.to))
  return {run:graph.run,revision:graph.revision,integrity:graph.integrity,matches,links}
}

if (import.meta.main) {
  try {
    const [id,...query]=process.argv.slice(2)
    const run=readRun(id)
    assert.ok(run)
    console.log(JSON.stringify(searchEvidence(graphFor(run),query.join(' ')),null,2))
  } catch {
    console.error('Evidence query held. Use a saved run ID and an evidence term.')
    process.exitCode=1
  }
}
