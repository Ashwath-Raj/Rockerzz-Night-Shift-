import assert from 'node:assert/strict'
import { sendJson as send, tokenStatus } from './http.mjs'
import { allowedClient } from '../loopback.mjs'
import { evidenceBackends } from './graph-backend.mjs'
import { filters, nodeId, page, queryTerms, relatedKinds, snapshotId } from './graph-options.mjs'

const filterKeys=['run','revision','kind','worker','scope']
const accepted=new Set(['q','view','backend','snapshot','id','relation','limit','offset','depth',...filterKeys])
const operations=new Set(['search','snapshot','node','neighbors','graph','cross'])

function requestFor(url,preferred) {
  const values=Object.create(null)
  for (const [key,value] of url.searchParams) {
    assert.ok(accepted.has(key) && !Object.hasOwn(values,key) && value.length<=240,'Invalid evidence parameter')
    values[key]=value
  }
  const {view='search',backend=preferred,snapshot,id,relation,q}=values
  assert.ok(operations.has(view) && ['sqlite','neo4j'].includes(backend))
  const number=key=>{
    if (values[key]===undefined) return undefined
    assert.match(values[key],/^\d{1,4}$/)
    return Number(values[key])
  }
  const paging=page({limit:number('limit'),offset:number('offset')})
  const depth=number('depth')??2
  assert.ok(depth>=1 && depth<=3)
  if (view==='search') {
    queryTerms(q)
    filters(values)
    const where=Object.fromEntries(filterKeys.filter(key=>Object.hasOwn(values,key)).map(key=>[key,values[key]]))
    return {backend,query:store=>store.search(q,{...paging,...where})}
  }
  assert.match(snapshot,snapshotId)
  if (view==='snapshot') return {backend,query:store=>store.metadata(snapshot)}
  assert.match(id,nodeId)
  if (view==='node') return {backend,query:store=>store.findNode(snapshot,id)}
  if (view==='cross') {
    filters({scope:values.scope})
    if (relation!==undefined) assert.ok(relatedKinds.has(relation))
    return {backend,query:store=>store.cross(snapshot,id,{...paging,relation,scope:values.scope})}
  }
  if (relation!==undefined) assert.match(relation,nodeId)
  return {backend,query:store=>view==='neighbors'?store.neighbors(snapshot,id,{...paging,relation}):
    store.traverse(snapshot,id,{limit:paging.limit,depth,relation})}
}

export function platformEvidenceHandler(root,token=()=>process.env.PROOFSHIFT_PLATFORM_TOKEN,backends=evidenceBackends(root)) {
  return async (req,res,next) => {
    const url=new URL('http://local'+(req.url?.startsWith('/')?req.url:'/'))
    if (url.pathname!=='/api/platform/evidence') return next()
    if (!allowedClient(req)) return send(res,403,{error:'Use the local loopback server.'})
    if (req.method!=='GET') return send(res,405,{error:'Evidence search is read-only.'})
    const status=tokenStatus(req,token())
    if (status!==200) return send(res,status,{error:status===503?'Local search access is not configured.':'Enter the local operator token.'})
    let request
    try { request=requestFor(url,backends.preferred()) }
    catch { return send(res,400,{error:'Check the search terms, evidence identifiers and query limits.'}) }
    const {backend,query}=request
    try {
      const result=await backends.use(backend,query)
      if (result===null) return send(res,404,{backend,error:'Evidence record is absent from this backend.'})
      return send(res,200,{backend,...result})
    } catch {
      return send(res,503,{backend,error:backend==='neo4j'?
        'Neo4j retrieval is unavailable. Retry or select SQLite explicitly.':
        'SQLite evidence index is unavailable. Index a verified run first.'})
    }
  }
}

export function platformEvidencePlugin(root=process.cwd(),token,backends=evidenceBackends(root)) {
  const handler=platformEvidenceHandler(root,token,backends)
  function configure(server) {
    server.middlewares.use(handler)
    server.httpServer?.once('close',()=>{ void backends.close() })
  }
  return {name:'proofshift-platform-evidence',configureServer:configure,configurePreviewServer:configure}
}
