import assert from 'node:assert/strict'
import { lstatSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { directory } from '../files.mjs'
import { fingerprint } from '../identity.mjs'

const runId=/^(?:qualification|repair|smoke)-[a-zA-Z0-9]{6}$/
const sha=/^[a-f0-9]{40}$/
const nodeId=/^[a-zA-Z0-9-]{1,80}$/
const scopes=new Set(['verified local run','reconciled public extract','verified worker rehearsal'])
const terms = text => [...new Set(text.toLowerCase().match(/[a-z0-9-]+/g) ?? [])]
const ddl = `
  CREATE TABLE IF NOT EXISTS evidence_snapshots (
    digest TEXT PRIMARY KEY, run TEXT NOT NULL, revision TEXT NOT NULL,
    scope TEXT NOT NULL, observed_at TEXT NOT NULL, indexed_at TEXT NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS evidence_heads (
    run TEXT NOT NULL, scope TEXT NOT NULL, digest TEXT NOT NULL REFERENCES evidence_snapshots(digest),
    PRIMARY KEY(run,scope)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS evidence_nodes (
    snapshot TEXT NOT NULL REFERENCES evidence_snapshots(digest),
    id TEXT NOT NULL, kind TEXT NOT NULL, display TEXT NOT NULL, citation TEXT NOT NULL,
    search_text TEXT NOT NULL, weight INTEGER NOT NULL,
    PRIMARY KEY(snapshot,id)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS evidence_edges (
    snapshot TEXT NOT NULL, source TEXT NOT NULL, target TEXT NOT NULL, relation TEXT NOT NULL,
    PRIMARY KEY(snapshot,source,target,relation),
    FOREIGN KEY(snapshot,source) REFERENCES evidence_nodes(snapshot,id),
    FOREIGN KEY(snapshot,target) REFERENCES evidence_nodes(snapshot,id)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS evidence_revision ON evidence_snapshots (revision);
  CREATE INDEX IF NOT EXISTS evidence_edge_target ON evidence_edges (snapshot,target);
  PRAGMA user_version=1;
`

export function evidencePath(root, writable=false) {
  const base=directory(root)
  for (const child of ['.proofshift','.proofshift/platform']) {
    const path=join(base,child)
    if (!lstatSync(path,{throwIfNoEntry:false}) && !writable) return null
    directory(path,writable)
    privatePath(path)
  }
  const path=join(base,'.proofshift','platform','evidence.sqlite')
  for (const name of [path,path+'-wal',path+'-shm',path+'-journal']) {
    const stat=lstatSync(name,{throwIfNoEntry:false})
    if (!stat) continue
    assert.ok(stat.isFile() && stat.nlink===1,'Invalid evidence index path')
    privatePath(name)
  }
  if (!writable && !lstatSync(path,{throwIfNoEntry:false})) return null
  return path
}

function privatePath(path) {
  if (process.platform==='win32') return
  const {uid,mode}=lstatSync(path)
  assert.ok(uid===process.getuid() && (mode&0o077)===0,'Evidence directory or database must be private')
}

function graphIdentity(graph) {
  assert.match(graph.run,runId)
  assert.match(graph.revision,sha)
  assert.ok(scopes.has(graph.scope))
  assert.equal(new Date(graph.observedAt).toISOString(),graph.observedAt)
  assert.ok(graph.nodes.length>0 && graph.nodes.length<=1400)
  assert.ok(graph.edges.length<=2800)
  const ids=new Set()
  const nodes=graph.nodes.map(node=>{
    const {id,type,text,reference,revision}=node
    assert.match(id,nodeId)
    assert.equal(revision,graph.revision)
    assert.ok(!ids.has(id),'Duplicate evidence node')
    ids.add(id)
    assert.match(type,nodeId)
    assert.ok(typeof text==='string' && text.length>0 && text.length<=600)
    assert.ok(typeof reference==='string' && reference.length>0 && reference.length<=160)
    return {id,type,text,reference}
  })
  const edges=graph.edges.map(({from,to,relation})=>{
    assert.ok(ids.has(from) && ids.has(to),'Unresolved evidence relationship')
    assert.match(relation,nodeId)
    return {from,to,relation}
  })
  return {run:graph.run,revision:graph.revision,scope:graph.scope,observedAt:graph.observedAt,nodes,edges}
}

export class EvidenceIndex {
  #db
  constructor(path,{readOnly=false}={}) {
    this.#db=new DatabaseSync(path,{readOnly,timeout:3000})
    try {
      const {user_version:version}=this.#db.prepare('PRAGMA user_version').get()
      if (!version && !readOnly) this.#initialize()
      else assert.equal(version,1,'Unsupported evidence index version')
    } catch (error) {
      this.close()
      throw error
    }
  }

  #initialize() {
    this.#db.exec('BEGIN IMMEDIATE')
    try {
      this.#db.exec(ddl)
      this.#db.exec('COMMIT')
    } catch(error) {
      this.#db.exec('ROLLBACK')
      throw error
    }
  }

  close() { this.#db.close() }

  ingest(graph) {
    const data=graphIdentity(graph)
    const id=fingerprint(data)
    const {run,revision,scope,observedAt}=data
    this.#db.exec('BEGIN IMMEDIATE')
    try {
      const head=this.#db.prepare(`SELECT s.revision,s.digest FROM evidence_heads h
        JOIN evidence_snapshots s ON h.digest=s.digest WHERE h.run=?`).get(run)
      if (head) assert.equal(head.revision,revision,'Run revision changed')
      const existing=this.#db.prepare('SELECT digest FROM evidence_snapshots WHERE digest=?').get(id)
      if (!existing) this.#insert(id,data)
      this.#db.prepare(`INSERT INTO evidence_heads (run,scope,digest) VALUES (?,?,?)
        ON CONFLICT(run,scope) DO UPDATE SET digest=excluded.digest`).run(run,scope,id)
      this.#db.exec('COMMIT')
      return {run,revision,scope,observedAt,snapshot:id,nodes:data.nodes.length,edges:data.edges.length}
    } catch(error) {
      this.#db.exec('ROLLBACK')
      throw error
    }
  }

  #insert(snapshot,data) {
    this.#db.prepare('INSERT INTO evidence_snapshots VALUES (?,?,?,?,?,?)').run(
      snapshot,data.run,data.revision,data.scope,data.observedAt,new Date().toISOString(),
    )
    const node=this.#db.prepare('INSERT INTO evidence_nodes VALUES (?,?,?,?,?,?,?)')
    for (const item of data.nodes) {
      const {id,type,text,reference}=item
      const weight=['run','revision','ledger','review','verification','gate'].includes(type)?1:0
      node.run(snapshot,id,type,text,reference,' '+terms([id,type,text,data.run,data.revision].join(' ')).join(' ')+' ',weight)
    }
    const edge=this.#db.prepare('INSERT INTO evidence_edges VALUES (?,?,?,?)')
    for (const item of data.edges) edge.run(snapshot,item.from,item.to,item.relation)
  }

  snapshot(id) {
    assert.match(id,/^[a-f0-9]{64}$/)
    const row=this.#db.prepare('SELECT run,revision,scope,observed_at AS observedAt FROM evidence_snapshots WHERE digest=?').get(id)
    if (!row) return null
    const nodes=this.#db.prepare('SELECT id,kind AS type,display AS text,citation AS reference FROM evidence_nodes WHERE snapshot=? ORDER BY rowid')
      .all(id).map(node=>({...node,revision:row.revision}))
    const edges=this.#db.prepare('SELECT source AS "from",target AS "to",relation FROM evidence_edges WHERE snapshot=? ORDER BY rowid')
      .all(id).map(({from,to,relation})=>({from,to,relation}))
    const graph={...row,nodes,edges}
    assert.equal(fingerprint(graphIdentity(graph)),id,'Evidence graph changed')
    return {id,graph}
  }

  search(query,{revision,run,kind,worker}={}) {
    assert.ok(typeof query==='string' && query.length<=240,'Use a query of at most 240 characters')
    const tokens=terms(query)
    assert.ok(tokens.length>=1 && tokens.length<=12,'Use between one and twelve distinct search terms')
    if (revision!==undefined) assert.match(revision,sha)
    if (run!==undefined) assert.match(run,runId)
    if (kind!==undefined) assert.match(kind,nodeId)
    if (worker!==undefined) assert.match(worker,/^[1-9][0-9]{0,9}$/)
    const workerToken=worker?' worker-'+worker+' ':null
    const matches=this.#db.prepare(`
      WITH inputs AS (SELECT value AS token FROM json_each(?)), ranked AS (
        SELECT s.run,s.revision,s.scope,s.digest AS snapshot,s.observed_at AS observedAt,
          s.indexed_at AS indexedAt,n.id,n.kind,n.display AS text,n.citation,n.weight,
          (SELECT sum(instr(n.search_text,token)>0) FROM inputs) AS score
        FROM evidence_heads h JOIN evidence_snapshots s ON s.digest=h.digest
        JOIN evidence_nodes n ON n.snapshot=s.digest
        WHERE (? IS NULL OR s.revision=?) AND (? IS NULL OR s.run=?)
          AND (? IS NULL OR n.kind=?) AND (? IS NULL OR instr(n.search_text,?)>0)
      )
      SELECT * FROM ranked WHERE score>0
      ORDER BY score DESC,weight DESC,observedAt DESC,run,scope,id LIMIT 20
    `).all(JSON.stringify(tokens.map(token=>' '+token+' ')),revision??null,revision??null,run??null,run??null,kind??null,kind??null,workerToken,workerToken)
    const connections=this.#db.prepare(`
      SELECT n.id,n.kind,n.display AS text,n.citation,min(neighbors.relation) AS relation
      FROM evidence_nodes n JOIN (
        SELECT target AS id,relation FROM evidence_edges WHERE snapshot=? AND source=?
        UNION
        SELECT source AS id,relation FROM evidence_edges WHERE snapshot=? AND target=?
      ) neighbors ON neighbors.id=n.id
      WHERE n.snapshot=? GROUP BY n.id ORDER BY n.weight DESC,n.id LIMIT 6
    `)
    function related(row) {
      const seen=new Set([row.id])
      const hits=[]
      const neighbors=id=>connections.all(row.snapshot,id,row.snapshot,id,row.snapshot)
      const add=(neighbor,distance,via)=>{
        if (seen.has(neighbor.id) || hits.length>=5) return
        seen.add(neighbor.id)
        hits.push({...neighbor,distance,via})
      }
      const direct=neighbors(row.id)
      for (const item of direct) add(item,1,row.id)
      for (const item of direct) {
        if (hits.length>=5) break
        for (const next of neighbors(item.id)) add(next,2,item.id)
      }
      return hits
    }
    const sameRevision=this.#db.prepare(`
      SELECT s.run,s.scope,s.observed_at AS observedAt FROM evidence_heads h
      JOIN evidence_snapshots s ON h.digest=s.digest
      WHERE s.revision=? AND s.run<>? ORDER BY s.run,s.scope LIMIT 5
    `)
    const resolved=matches.map(row=>({
      ...row,related:related(row),
      sameRevision:sameRevision.all(row.revision,row.run),
    }))
    const cited=resolved.slice(0,5).map(({id,text,citation,revision,run,scope,observedAt})=>
      ({id,text,citation,revision,run,scope,observedAt}))
    return {matches:resolved,handover:{status:cited.length?'cited-records':'no-evidence',records:cited}}
  }
}
