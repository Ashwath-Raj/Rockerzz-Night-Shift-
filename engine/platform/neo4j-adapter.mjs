import assert from 'node:assert/strict'

// The caller supplies an already authorized Neo4j session and selects a single
// verified SQLite snapshot. Never synchronize workspace paths or credentials.
export const neo4jConstraints=[
  'CREATE CONSTRAINT proofshift_snapshot IF NOT EXISTS FOR (s:ProofShiftSnapshot) REQUIRE s.id IS UNIQUE',
  'CREATE CONSTRAINT proofshift_evidence IF NOT EXISTS FOR (n:ProofShiftEvidence) REQUIRE (n.snapshot,n.id) IS UNIQUE',
  'CREATE CONSTRAINT proofshift_revision IF NOT EXISTS FOR (r:ProofShiftRevision) REQUIRE r.sha IS UNIQUE',
]

export async function mirrorSnapshot(index,id,session) {
  const saved=index.snapshot(id)
  assert.ok(saved,'Unknown evidence snapshot')
  const {graph:{run,revision,scope,observedAt,nodes,edges}}=saved
  await session.executeWrite(async tx=>{
    await tx.run(`
      MERGE (s:ProofShiftSnapshot {id:$id})
      ON CREATE SET s.run=$run,s.scope=$scope,s.observedAt=$observedAt
      MERGE (r:ProofShiftRevision {sha:$revision})
      MERGE (s)-[:PINNED_TO]->(r)
    `,{id,run,revision,scope,observedAt})
    await tx.run(`
      MATCH (s:ProofShiftSnapshot {id:$id})
      UNWIND $nodes AS row
      MERGE (n:ProofShiftEvidence {snapshot:$id,id:row.id})
      ON CREATE SET n.kind=row.type,n.text=row.text,n.citation=row.reference
      MERGE (s)-[:CONTAINS]->(n)
    `,{id,nodes})
    await tx.run(`
      UNWIND $edges AS edge
      MATCH (a:ProofShiftEvidence {snapshot:$id,id:edge.from})
      MATCH (b:ProofShiftEvidence {snapshot:$id,id:edge.to})
      MERGE (a)-[:EVIDENCE_LINK {relation:edge.relation}]->(b)
    `,{id,edges})
  })
  return {id,run,revision,nodes:nodes.length,edges:edges.length}
}
