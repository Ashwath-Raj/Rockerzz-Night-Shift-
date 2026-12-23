import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { initializeNeo4j, mirrorRevisionAncestry, Neo4jEvidence } from '../../engine/platform/neo4j-adapter.mjs'
import { platformEvidenceHandler } from '../../engine/platform/evidence-api.mjs'

const snapshot='d'.repeat(64)
const revision='a'.repeat(40)
const descendant='b'.repeat(40)
const first={snapshot,revision,run:'repair-MOCK01',scope:'verified local run',observedAt:'2026-12-23T11:00:00.000Z',
  id:'finding',kind:'failure',text:'A lost acknowledgement',citation:'events.jsonl#L4'}
const second={...first,id:'worker-2',kind:'worker',relation:'worker-assigned',citation:'events.jsonl#L5'}
const third={...first,id:'partition',kind:'verification',relation:'executed-partition',citation:'events.jsonl#L8'}
const result=items=>({records:items.map(item=>({toObject:()=>item}))})

function mockedSession() {
  const queries=[]
  const tx={async run(query,args) {
    queries.push({query,args})
    if (query.includes('VERIFIED_ANCESTOR') && query.includes('MERGE')) return result([{ancestor:args.ancestor}])
    if (query.includes("reduce(score")) return result([first,second,third])
    if (query.includes("s.run<>a.run")) return result([{...third,revision:descendant,run:'smoke-MOCK02',relation:args.relation}])
    if (query.includes('MATCH (a)-[e:EVIDENCE_LINK]')) {
      if (args.id==='finding') return result([second])
      if (args.id==='worker-2') return result([{...first,relation:'worker-assigned'},third])
      return result([])
    }
    if (query.includes('CONTAINS')) return result(args.id==='finding'?[first]:[])
    if (query.includes('RETURN s.id')) return result([{snapshot,revision,run:first.run,scope:first.scope,observedAt:first.observedAt}])
    return result([])
  }}
  return {queries,executeRead:work=>work(tx),executeWrite:work=>work(tx)}
}

test('mocked Neo4j driver uses parameterized schema, lookup, search, pagination and bounded read operations',async()=>{
  const mock=mockedSession()
  const graph=new Neo4jEvidence(mock)
  await initializeNeo4j(mock)
  assert.equal(mock.queries.length,3)
  assert.equal((await graph.metadata(snapshot)).revision,revision)
  assert.deepEqual(await graph.findNode(snapshot,'finding'),first)
  assert.equal(await graph.findNode(snapshot,'absent'),null)
  assert.equal(await graph.neighbors(snapshot,'absent'),null)
  const filters={kind:'failure',run:first.run,revision,scope:first.scope,limit:2,offset:2}
  const found=await graph.search('lost acknowledgement',filters)
  assert.equal(found.nextOffset,4)
  assert.equal(found.handover.records[0].citation,first.citation)
  const {limit:_limit,...sentFilters}=filters
  assert.deepEqual(mock.queries.at(-1).args,{...sentFilters,workerToken:null,tokens:[' lost ',' acknowledgement '],take:3})
  assert.equal((await graph.neighbors(snapshot,'finding',{relation:'worker-assigned'})).items[0].id,second.id)
  const shallow=await graph.traverse(snapshot,'finding',{depth:1})
  assert.equal(shallow.links.length,1)
  const deep=await graph.traverse(snapshot,'finding',{depth:3})
  assert.deepEqual(deep.links.map(({id,distance,via})=>[id,distance,via]),[
    ['worker-2',1,'finding'],['partition',2,'worker-2'],
  ])
  await assert.rejects(graph.traverse(snapshot,'finding',{depth:4}),/Invalid graph depth/)
  assert.throws(()=>graph.search('lost',{limit:200}),/Invalid limit/)
  await mirrorRevisionAncestry(mock,revision,descendant)
  const cross=await graph.cross(snapshot,'finding',{relation:'revision-lineage'})
  assert.equal(cross.items[0].revision,descendant)
  assert.equal(cross.items[0].citation,third.citation)
})

test('mocked Moth Neo4j outage responds explicitly and reconnects on a later request',async t=>{
  const token='test-graph-backend-recovery-token'
  let online=false
  const backends={preferred:()=>'neo4j',async use(backend,work) {
    if (backend==='neo4j') {
      if (!online) throw new Error('Driver unavailable')
      return work(new Neo4jEvidence(mockedSession()))
    }
    return work({search:()=>({matches:[],handover:{records:[]}})})
  }}
  const handler=platformEvidenceHandler(process.cwd(),()=>token,backends)
  const server=createServer((req,res)=>handler(req,res,()=>res.writeHead(404).end()))
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>new Promise(resolve=>server.close(resolve)))
  const endpoint='http://127.0.0.1:'+server.address().port+'/api/platform/evidence'
  const auth={headers:{Authorization:'Bearer '+token}}
  const missing=await fetch(endpoint+'?q=lost',auth)
  assert.equal(missing.status,503)
  assert.equal((await missing.json()).backend,'neo4j')
  const fallback=await fetch(endpoint+'?q=lost&backend=sqlite',auth)
  assert.equal((await fallback.json()).backend,'sqlite')
  online=true
  const retry=await fetch(endpoint+'?q=lost',auth)
  assert.equal((await retry.json()).matches[0].citation,first.citation)
  const exact=await fetch(endpoint+'?view=node&snapshot='+snapshot+'&id=finding',auth)
  assert.equal((await exact.json()).backend,'neo4j')
})
