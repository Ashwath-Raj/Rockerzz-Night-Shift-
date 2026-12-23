import test from 'node:test'
import assert from 'node:assert/strict'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { EvidenceIndex, evidencePath } from '../../engine/platform/evidence-index.mjs'
import { platformEvidenceHandler } from '../../engine/platform/evidence-api.mjs'
import { loadLocalEvidence, loadPublishedEvidence } from '../../engine/platform/import-evidence.mjs'
import { repairFixture } from './repair-fixture.mjs'

const archive=loadPublishedEvidence(process.cwd())
const token='local-test-token-for-evidence-api-2026'

function indexFixture(t) {
  const root=mkdtempSync(join(tmpdir(),'proofshift-platform-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const path=evidencePath(root,true)
  writeFileSync(path,'',{mode:0o600})
  return {root,path}
}

test('platform evidence survives restart with revision, run and source references',t=>{
  const {path}=indexFixture(t)
  const index=new EvidenceIndex(path)
  const saved=index.ingest(archive)
  assert.deepEqual(index.ingest(archive),saved)
  const related=structuredClone(archive)
  related.scope='verified local run'
  related.run='qualification-Ab1234'
  index.ingest(related)
  index.close()

  const reopened=new EvidenceIndex(path,{readOnly:true})
  try {
    const {matches}=reopened.search('simulated refund histories',{run:archive.run})
    assert.equal(matches[0].text,'493265664 simulated refund histories across 448 campaigns')
    assert.equal(matches[0].citation,'result.json')
    assert.equal(matches[0].revision,archive.revision)
    assert.ok(matches[0].related.some(row=>row.citation==='start.json'))
    assert.equal(matches[0].sameRevision[0].run,related.run)
    assert.deepEqual(reopened.search('refund',{revision:'1'.repeat(40)}).matches,[])
  } finally { reopened.close() }
})

test('platform evidence preserves the current head after a failed atomic ingest',t=>{
  const {path}=indexFixture(t)
  const index=new EvidenceIndex(path)
  try {
    const saved=index.ingest(archive)
    const invalid=structuredClone(archive)
    invalid.nodes[0].text='uncommitted candidate'
    invalid.edges.push(invalid.edges[0])
    assert.throws(()=>index.ingest(invalid),/UNIQUE/)
    const stale=structuredClone(archive)
    stale.revision='1'.repeat(40)
    for (const node of stale.nodes) node.revision=stale.revision
    assert.throws(()=>index.ingest(stale),/Run revision changed/)
    assert.equal(index.search('qualification',{run:archive.run}).matches[0].snapshot,saved.snapshot)
    assert.deepEqual(index.search('uncommitted candidate').matches,[])
  } finally { index.close() }
})

test('platform evidence rejects interrupted and synthetic inputs outside a matching Git checkout',t=>{
  const {root}=indexFixture(t)
  const partial=repairFixture(root,'repair-Incomp',true)
  assert.throws(()=>loadLocalEvidence(root,partial.id),/has not verified/)
  const sample=repairFixture(root,'repair-Fake01')
  sample.update('release.json',release=>{release.manifest.source.tree='1'.repeat(40)})
  assert.throws(()=>loadLocalEvidence(root,sample.id),/has not verified/)
})

test('platform evidence API fences cross-origin and unauthenticated requests',async t=>{
  const {root,path}=indexFixture(t)
  const index=new EvidenceIndex(path)
  index.ingest(archive)
  index.close()
  const handler=platformEvidenceHandler(root,()=>token)
  const server=createServer((req,res)=>handler(req,res,()=>{res.writeHead(404).end()}))
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>new Promise(resolve=>server.close(resolve)))
  const host='127.0.0.1:'+server.address().port
  const url='http://'+host+'/api/platform/evidence'
  const auth={Authorization:'Bearer '+token}
  const cases=[
    [url+'?q=refund',{},401],
    [url+'?q=refund',{headers:{Authorization:'Bearer '+token+'x'}},401],
    [url+'?q=refund',{headers:{...auth,Origin:'https://foreign.invalid'}},403],
    [url+'?q=refund',{headers:{...auth,Origin:'http://'+host}},200],
    [url+'?q=refund',{headers:auth,method:'POST'},405],
    [url+'?q=refund&q=other',{headers:auth},400],
    [url+'?q=refund&revision=stale',{headers:auth},400],
  ]
  for (const [target,options,status] of cases) {
    const res=await fetch(target,options)
    assert.equal(res.status,status)
    assert.equal(res.headers.get('cache-control'),'no-store')
    const content=await res.text()
    assert.ok(!content.includes(token))
    if (status===200) assert.match(content,/493265664 simulated refund histories/)
  }
  if (process.platform!=='win32') {
    chmodSync(path,0o644)
    assert.throws(()=>evidencePath(root),/must be private/)
  }
})

test('evidence type filters, cited handover and Neo4j boundary preserve exact graph identity',async t=>{
  const {mirrorSnapshot}=await import('../../engine/platform/neo4j-adapter.mjs')
  const {path}=indexFixture(t)
  const index=new EvidenceIndex(path)
  try {
    const saved=index.ingest(archive)
    const result=index.search('simulated refund histories',{kind:'verification'})
    assert.equal(result.matches.length,1)
    assert.equal(result.handover.records[0].citation,'result.json')
    assert.equal(result.handover.records[0].revision,archive.revision)
    assert.ok(result.matches[0].related.every(item=>item.relation && item.via))
    assert.equal(index.search('simulated refund histories',{worker:'3333'}).handover.status,'no-evidence')
    assert.throws(()=>index.search('refund',{worker:'not-a-pid'}))
    const calls=[]
    let transactions=0
    const session={async executeWrite(work) {
      transactions++
      await work({run:async(cypher,params)=>{
        calls.push({cypher,params})
        let values=[]
        if (cypher.includes('RETURN s.id AS snapshot')) values=[{snapshot:params.id,run:archive.run,revision:archive.revision,
          scope:archive.scope,observedAt:archive.observedAt}]
        if (cypher.includes('ORDER BY id LIMIT')) values=archive.nodes.map(({id,type,text,reference})=>
          ({snapshot:params.id,id,type,text,reference}))
        if (cypher.includes('ORDER BY from,to,relation')) values=archive.edges.map(edge=>({...edge,snapshot:params.id}))
        return {records:values.map(value=>({toObject:()=>value}))}
      }})
    }}
    const mirrored=await mirrorSnapshot(index,saved.snapshot,session)
    assert.deepEqual(mirrored,{id:saved.snapshot,run:archive.run,revision:archive.revision,
      nodes:archive.nodes.length,edges:archive.edges.length})
    assert.equal(transactions,1)
    assert.equal(calls.length,5)
    assert.equal(calls[1].params.nodes.find(item=>item.id==='qualification-result').reference,'result.json')
    assert.equal(calls[2].params.edges[0].relation,'pinned-to')
  } finally { index.close() }
})
