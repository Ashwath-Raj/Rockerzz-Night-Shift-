import assert from 'node:assert/strict'
import { EvidenceIndex, evidencePath } from '../engine/platform/evidence-index.mjs'
import { initializeNeo4j, mirrorRevisionAncestry, mirrorSnapshot, Neo4jEvidence } from '../engine/platform/neo4j-adapter.mjs'
import { openGraphDriver } from '../engine/platform/graph-backend.mjs'
import { revisionId, snapshotId } from '../engine/platform/graph-options.mjs'
import { git } from '../engine/release.mjs'

async function command([action,...args],session) {
  if (action==='init' && args.length===0) {
    await initializeNeo4j(session)
    return {backend:'neo4j',schema:'ready'}
  }
  if (action==='mirror' && args.length===1) {
    assert.match(args[0],snapshotId)
    const path=evidencePath(process.cwd())
    assert.ok(path)
    const index=new EvidenceIndex(path,{readOnly:true})
    try { return await mirrorSnapshot(index,args[0],session) } finally { index.close() }
  }
  if (action==='lineage' && args.length===2) {
    const [ancestor,descendant]=args
    for (const sha of args) assert.match(sha,revisionId)
    assert.notEqual(ancestor,descendant)
    git('merge-base','--is-ancestor',ancestor,descendant)
    await mirrorRevisionAncestry(session,ancestor,descendant)
    return {ancestor,descendant}
  }
  const graph=new Neo4jEvidence(session)
  if (action==='snapshot' && args.length===1) return graph.metadata(args[0])
  if (action==='node' && args.length===2) return graph.findNode(...args)
  if (action==='graph' && args.length===2) return graph.traverse(...args)
  if (action==='cross' && args.length===3) return graph.cross(args[0],args[1],{relation:args[2]})
  if (action==='search' && args.length) return graph.search(args.join(' '))
  throw new Error('Unknown graph command')
}

try {
  const {driver,database}=openGraphDriver()
  try {
    const session=driver.session({database})
    try { console.log(JSON.stringify({backend:'neo4j',result:await command(process.argv.slice(2),session)},null,2)) }
    finally { await session.close() }
  } finally { await driver.close() }
} catch {
  console.error('Neo4j operation held. Check configuration, access, snapshot integrity and the command in docs/GRAPH_RETRIEVAL_NEO4J.md.')
  process.exitCode=1
}
