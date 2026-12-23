import assert from 'node:assert/strict'
import { byCode, canonical } from '../identity.mjs'
import { filters, handover, nodeId, page, queryTerms, rankWeight, revisionId, runId,
  searchText, slicePage, snapshotId, walk } from './graph-options.mjs'

export const neo4jConstraints=[
  'CREATE CONSTRAINT proofshift_snapshot IF NOT EXISTS FOR (s:ProofShiftSnapshot) REQUIRE s.id IS UNIQUE',
  'CREATE CONSTRAINT proofshift_evidence IF NOT EXISTS FOR (n:ProofShiftEvidence) REQUIRE (n.snapshot,n.id) IS UNIQUE',
  'CREATE CONSTRAINT proofshift_revision IF NOT EXISTS FOR (r:ProofShiftRevision) REQUIRE r.sha IS UNIQUE',
]

export async function initializeNeo4j(session) {
  // Each schema change is independently idempotent.
  for (const statement of neo4jConstraints) await session.executeWrite(tx=>tx.run(statement))
}

const metadataFields='s.id AS snapshot,s.run AS run,s.revision AS revision,s.scope AS scope,s.observedAt AS observedAt'
const nodeFields=metadataFields+',n.id AS id,n.kind AS kind,n.text AS text,n.citation AS citation'
const order='observedAt DESC,run,scope,snapshot,id'
const META=`MATCH (s:ProofShiftSnapshot {id:$snapshot}) RETURN ${metadataFields} LIMIT 2`
const NODE=`MATCH (s:ProofShiftSnapshot {id:$snapshot})-[:CONTAINS]->(n:ProofShiftEvidence {snapshot:$snapshot,id:$id})
  RETURN ${nodeFields} LIMIT 2`
const NEIGHBORS=`MATCH (s:ProofShiftSnapshot {id:$snapshot})-[:CONTAINS]->(a:ProofShiftEvidence {snapshot:$snapshot,id:$id})
  MATCH (a)-[e:EVIDENCE_LINK]-(n:ProofShiftEvidence {snapshot:$snapshot})
  WHERE n.id<>$id AND ($relation IS NULL OR e.relation=$relation)
  RETURN DISTINCT ${nodeFields},e.relation AS relation,n.weight AS weight
  ORDER BY weight DESC,id,relation SKIP toInteger($offset) LIMIT toInteger($take)`
const SEARCH=`MATCH (s:ProofShiftSnapshot)-[:CONTAINS]->(n:ProofShiftEvidence)
  WHERE n.snapshot=s.id AND ($scope IS NULL OR s.scope=$scope) AND ($run IS NULL OR s.run=$run)
    AND ($revision IS NULL OR s.revision=$revision) AND ($kind IS NULL OR n.kind=$kind)
    AND ($workerToken IS NULL OR n.searchText CONTAINS $workerToken)
  WITH s,n,reduce(score=0,token IN $tokens | score+CASE WHEN n.searchText CONTAINS token THEN 1 ELSE 0 END) AS score
  WHERE score>0
  RETURN DISTINCT ${nodeFields},score,n.weight AS weight
  ORDER BY score DESC,weight DESC,${order} SKIP toInteger($offset) LIMIT toInteger($take)`
const CROSS=`MATCH (a:ProofShiftSnapshot {id:$snapshot}), (s:ProofShiftSnapshot)-[:CONTAINS]->(n:ProofShiftEvidence)
  WHERE s.run<>a.run AND n.snapshot=s.id AND ($scope IS NULL OR s.scope=$scope) AND (
    ($relation='shared-revision' AND s.revision=a.revision AND n.kind='run')
    OR ($relation='shared-failure-family' AND EXISTS {
      MATCH (a)-[:CONTAINS]->(f:ProofShiftEvidence)
      WHERE f.snapshot=a.id AND (
        (f.kind='failure-family' AND n.kind='failure-family' AND f.id=n.id)
        OR (f.kind='failure' AND n.kind='failure'
          AND f.text STARTS WITH 'worker lost for partition ' AND n.text STARTS WITH 'worker lost for partition '))
    })
    OR ($relation='revision-lineage' AND n.kind='run' AND EXISTS {
      MATCH (a)-[:PINNED_TO]->(:ProofShiftRevision)-[:VERIFIED_ANCESTOR]-(:ProofShiftRevision)<-[:PINNED_TO]-(s)
    }))
  RETURN DISTINCT ${nodeFields},$relation AS relation
  ORDER BY ${order} SKIP toInteger($offset) LIMIT toInteger($take)`

async function rows(tx,statement,params) {
  const result=await tx.run(statement,params)
  return result.records.map(record=>record.toObject())
}

function one(result) {
  assert.ok(result.length<2,'Duplicate persisted evidence identity')
  return result[0]??null
}

function pagination(options) {
  const p=page(options)
  return {p,params:{offset:p.offset,take:p.limit+1}}
}

export async function mirrorSnapshot(index,id,session) {
  assert.match(id,snapshotId)
  const saved=index.snapshot(id)
  assert.ok(saved?.id===id,'Unknown evidence snapshot')
  const {graph:{run,revision,scope,observedAt,nodes,edges}}=saved
  const indexedNodes=nodes.map(node=>({...node,weight:rankWeight(node.type),
    searchText:searchText(node.id,node.type,node.text,run,revision)}))
  await session.executeWrite(async tx=>{
    const stored=one(await rows(tx,`
      MERGE (s:ProofShiftSnapshot {id:$id})
      ON CREATE SET s.run=$run,s.scope=$scope,s.observedAt=$observedAt
      SET s.revision=coalesce(s.revision,$revision)
      MERGE (r:ProofShiftRevision {sha:$revision})
      MERGE (s)-[:PINNED_TO]->(r)
      RETURN ${metadataFields}
    `,{id,run,revision,scope,observedAt}))
    assert.deepEqual(stored,{snapshot:id,run,revision,scope,observedAt},'Existing snapshot metadata differs')
    await tx.run(`
      MATCH (s:ProofShiftSnapshot {id:$id})
      UNWIND $nodes AS row
      MERGE (n:ProofShiftEvidence {snapshot:$id,id:row.id})
      ON CREATE SET n.kind=row.type,n.text=row.text,n.citation=row.reference
      SET n.searchText=row.searchText,n.weight=row.weight
      MERGE (s)-[:CONTAINS]->(n)
    `,{id,nodes:indexedNodes})
    await tx.run(`
      UNWIND $edges AS edge
      MATCH (a:ProofShiftEvidence {snapshot:$id,id:edge.from})
      MATCH (b:ProofShiftEvidence {snapshot:$id,id:edge.to})
      MERGE (a)-[:EVIDENCE_LINK {relation:edge.relation}]->(b)
    `,{id,edges})
    const storedNodes=await rows(tx,`
      MATCH (s:ProofShiftSnapshot {id:$id})-[:CONTAINS]->(n:ProofShiftEvidence)
      RETURN n.snapshot AS snapshot,n.id AS id,n.kind AS type,n.text AS text,n.citation AS reference
      ORDER BY id LIMIT 1401
    `,{id})
    const expected=nodes.map(({id:nodeId,type,text,reference})=>({snapshot:id,id:nodeId,type,text,reference}))
    const storedEdges=await rows(tx,`
      MATCH (a:ProofShiftEvidence {snapshot:$id})-[e:EVIDENCE_LINK]->(b:ProofShiftEvidence)
      RETURN a.id AS from,b.id AS to,e.relation AS relation,b.snapshot AS snapshot
      ORDER BY from,to,relation LIMIT 2801
    `,{id})
    const expectedEdges=edges.map(edge=>({...edge,snapshot:id}))
    assert.deepEqual(storedNodes.map(canonical).sort(byCode),expected.map(canonical).sort(byCode),'Graph node or citation conflict')
    assert.deepEqual(storedEdges.map(canonical).sort(byCode),expectedEdges.map(canonical).sort(byCode),'Missing or conflicting evidence links')
  })
  return {id,run,revision,nodes:nodes.length,edges:edges.length}
}

/** The caller verifies ancestry from the source Git checkout before invoking this writer. */
export async function mirrorRevisionAncestry(session,ancestor,descendant) {
  assert.match(ancestor,revisionId)
  assert.match(descendant,revisionId)
  assert.notEqual(ancestor,descendant)
  await session.executeWrite(async tx=>{
    const result=await rows(tx,`
      MATCH (a:ProofShiftRevision {sha:$ancestor}),(b:ProofShiftRevision {sha:$descendant})
      MERGE (a)-[:VERIFIED_ANCESTOR]->(b)
      RETURN a.sha AS ancestor LIMIT 2
    `,{ancestor,descendant})
    assert.equal(one(result)?.ancestor,ancestor,'Both revisions must exist')
  })
}

export class Neo4jEvidence {
  constructor(session) { this.session=session }

  #read(work) { return this.session.executeRead(work,{timeout:5000}) }

  metadata(snapshot) {
    assert.match(snapshot,snapshotId)
    return this.#read(async tx=>one(await rows(tx,META,{snapshot})))
  }

  findNode(snapshot,id) {
    assert.match(snapshot,snapshotId)
    assert.match(id,nodeId)
    return this.#read(async tx=>one(await rows(tx,NODE,{snapshot,id})))
  }

  neighbors(snapshot,id,options={}) {
    assert.match(snapshot,snapshotId)
    assert.match(id,nodeId)
    const {relation}=options
    if (relation!==undefined) assert.match(relation,nodeId)
    const {p,params}=pagination(options)
    return this.#read(async tx=>{
      const anchor=one(await rows(tx,NODE,{snapshot,id}))
      if (!anchor) return null
      return slicePage(await rows(tx,NEIGHBORS,{snapshot,id,relation:relation??null,...params}),p)
    })
  }

  traverse(snapshot,id,options={}) {
    assert.match(snapshot,snapshotId)
    assert.match(id,nodeId)
    const {relation}=options
    if (relation!==undefined) assert.match(relation,nodeId)
    return this.#read(async tx=>{
      const anchor=one(await rows(tx,NODE,{snapshot,id}))
      return walk(anchor,via=>rows(tx,NEIGHBORS,{snapshot,id:via,relation:relation??null,offset:0,take:8}),options)
    })
  }

  cross(snapshot,id,options={}) {
    assert.match(snapshot,snapshotId)
    assert.match(id,nodeId)
    const {scope}=filters(options)
    const relation=options.relation??'shared-revision'
    assert.ok(['shared-revision','shared-failure-family','revision-lineage'].includes(relation),'Invalid provenance relationship')
    const {p,params}=pagination(options)
    return this.#read(async tx=>{
      const anchor=one(await rows(tx,NODE,{snapshot,id}))
      if (!anchor) return null
      return slicePage(await rows(tx,CROSS,{snapshot,scope,relation,...params}),p)
    })
  }

  search(query,options={}) {
    const tokens=queryTerms(query)
    const filtersForQuery=filters(options)
    const {p,params}=pagination(options)
    return this.#read(async tx=>{
      const {items,nextOffset}=slicePage(await rows(tx,SEARCH,{...filtersForQuery,tokens,...params}),p)
      const matches=items.map(({score,weight,...item})=>({...item,score:Number(score),weight:Number(weight),related:[],sameRevision:[]}))
      return {matches,handover:handover(matches),nextOffset}
    })
  }
}
