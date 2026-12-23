import assert from 'node:assert/strict'
import { evidenceBackends, openGraphDriver, SqliteEvidence } from '../engine/platform/graph-backend.mjs'
import { EvidenceIndex, evidencePath } from '../engine/platform/evidence-index.mjs'
import { initializeNeo4j, mirrorRevisionAncestry, mirrorSnapshot, Neo4jEvidence } from '../engine/platform/neo4j-adapter.mjs'
import { platformEvidenceHandler } from '../engine/platform/evidence-api.mjs'
import { createServer } from 'node:http'
import { git } from '../engine/release.mjs'

const [qualification,second]=process.argv.slice(2)
assert.ok(qualification && second,'Supply two verified SQLite snapshot IDs')
const index=new EvidenceIndex(evidencePath(process.cwd()),{readOnly:true})
const local=new SqliteEvidence(index)
const conn=openGraphDriver()
const session=conn.driver.session({database:conn.database})
const neo=new Neo4jEvidence(session)
const anchor='qualification-result'
const keep=({id,text,citation,run,revision,scope})=>({id,text,citation,run,revision,scope})

try {
  await initializeNeo4j(session)
  await initializeNeo4j(session)
  const imported=await mirrorSnapshot(index,qualification,session)
  assert.deepEqual(await mirrorSnapshot(index,qualification,session),imported)
  const other=await mirrorSnapshot(index,second,session)
  assert.deepEqual(await neo.metadata(qualification),local.metadata(qualification))
  assert.deepEqual(await neo.findNode(qualification,anchor),local.findNode(qualification,anchor))
  assert.equal(await neo.findNode(qualification,'unknown-node'),null)
  assert.equal(await neo.neighbors(qualification,'unknown-node'),null)
  const search={run:imported.run,scope:'reconciled public extract',limit:3}
  const cloud=await neo.search('simulated refund histories',search)
  const offline=local.search('simulated refund histories',search)
  assert.deepEqual(cloud.matches.map(keep),offline.matches.map(keep))
  assert.ok(cloud.nextOffset===3)
  const later=await neo.search('simulated refund histories',{...search,offset:3})
  assert.ok(later.matches.every(item=>!cloud.matches.some(prior=>prior.id===item.id)))
  const related=await neo.neighbors(qualification,anchor,{relation:'records',limit:1})
  assert.ok(related.items.every(item=>item.relation==='records'))
  const graph=await neo.traverse(qualification,anchor,{depth:3,limit:8})
  assert.ok(graph.links.some(item=>item.relation==='pinned-to' && item.distance===2))
  assert.ok(graph.links.length<=8)

  if (other.revision!==imported.revision) {
    git('merge-base','--is-ancestor',imported.revision,other.revision)
    await mirrorRevisionAncestry(session,imported.revision,other.revision)
    const crossed=await neo.cross(qualification,anchor,{relation:'revision-lineage'})
    assert.ok(crossed.items.some(item=>item.snapshot===second && item.citation && item.revision===other.revision))
  } else {
    const crossed=await neo.cross(qualification,anchor)
    assert.ok(crossed.items.some(item=>item.snapshot===second && item.citation && item.revision===other.revision))
  }

  // An intentionally aborted real Bolt transaction uses a private test-only graph.
  const partial=structuredClone(index.snapshot(qualification))
  partial.id='e'.repeat(64)
  const aborting={executeWrite(work) {
    return session.executeWrite(tx=>work({async run(statement,params) {
      if (statement.includes('ORDER BY from,to,relation')) throw new Error('Injected transaction abort')
      return tx.run(statement,params)
    }}))
  }}
  await assert.rejects(mirrorSnapshot({snapshot:()=>partial},partial.id,aborting),/Injected transaction abort/)
  assert.equal(await neo.metadata(partial.id),null)

  const token='live-graph-browser-test-token-2026'
  const backends=evidenceBackends(process.cwd())
  const handler=platformEvidenceHandler(process.cwd(),()=>token,backends)
  const server=createServer((req,res)=>handler(req,res,()=>res.writeHead(404).end()))
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  try {
    const url='http://127.0.0.1:'+server.address().port+'/api/platform/evidence'
    for (const backend of ['sqlite','neo4j']) {
      const query=new URLSearchParams({backend,q:'simulated refund histories',run:imported.run})
      const response=await fetch(url+'?'+query,{headers:{Authorization:'Bearer '+token}})
      assert.equal(response.status,200)
      const body=await response.json()
      assert.equal(body.backend,backend)
      assert.equal(body.handover.records[0].citation,'result.json')
      assert.equal(body.handover.records[0].revision,imported.revision)
    }
  } finally {
    await new Promise(resolve=>server.close(resolve))
    await backends.close()
  }
  console.log('Live Neo4j verified:', imported, other, 'metadata, exact lookup, filtered pagination, bounded edges, cross-run citations, rollback and dual Moth API')
} finally {
  await session.close()
  await conn.driver.close()
  index.close()
}
