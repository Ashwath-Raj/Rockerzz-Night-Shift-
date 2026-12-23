import assert from 'node:assert/strict'
import neo4j from 'neo4j-driver'
import { EvidenceIndex, evidencePath } from './evidence-index.mjs'
import { Neo4jEvidence } from './neo4j-adapter.mjs'
import { walk } from './graph-options.mjs'

export class SqliteEvidence {
  constructor(index) { this.index=index }
  metadata(snapshot) { return this.index.metadata(snapshot) }
  findNode(snapshot,id) { return this.index.findNode(snapshot,id) }
  neighbors(snapshot,id,options) { return this.index.neighbors(snapshot,id,options) }
  traverse(snapshot,id,options) {
    return walk(this.findNode(snapshot,id),via=>
      this.neighbors(snapshot,via,{relation:options?.relation,limit:8}).items,options)
  }
  cross(snapshot,id,options) { return this.index.cross(snapshot,id,options) }
  search(query,options) { return this.index.search(query,options) }
}

export function openGraphDriver(env=process.env) {
  const uri=env.PROOFSHIFT_NEO4J_URI
  const user=env.PROOFSHIFT_NEO4J_USER
  const password=env.PROOFSHIFT_NEO4J_PASSWORD
  const database=env.PROOFSHIFT_NEO4J_DATABASE
  assert.ok(uri && user && password,'Missing Neo4j settings')
  const parsed=new URL(uri)
  assert.ok(['bolt:','bolt+s:','neo4j:','neo4j+s:'].includes(parsed.protocol) &&
    !parsed.username && !parsed.password && (!parsed.pathname || parsed.pathname==='/') && !parsed.hash && !parsed.search,
  'Invalid Neo4j connection URI')
  if (['bolt:','neo4j:'].includes(parsed.protocol))
    assert.ok(['localhost','127.0.0.1','[::1]'].includes(parsed.hostname),'Remote Neo4j requires TLS')
  const driver=neo4j.driver(uri,neo4j.auth.basic(user,password),{
    connectionTimeout:3000,connectionAcquisitionTimeout:4500,maxTransactionRetryTime:2000,
    maxConnectionPoolSize:8,disableLosslessIntegers:true,
  })
  return {driver,database}
}

export function evidenceBackends(root,env=process.env) {
  let connection
  return {
    preferred:()=>env.PROOFSHIFT_NEO4J_URI?'neo4j':'sqlite',
    async use(backend,operation) {
      if (backend==='sqlite') {
        const path=evidencePath(root)
        if (!path) throw new Error('No local index')
        const index=new EvidenceIndex(path,{readOnly:true})
        try { return await operation(new SqliteEvidence(index)) } finally { index.close() }
      }
      assert.equal(backend,'neo4j')
      connection??=openGraphDriver(env)
      const session=connection.driver.session({database:connection.database,defaultAccessMode:neo4j.session.READ})
      try { return await operation(new Neo4jEvidence(session)) } finally { await session.close() }
    },
    async close() {
      const closing=connection
      connection=undefined
      await closing?.driver.close()
    },
  }
}
