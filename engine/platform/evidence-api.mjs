import { sendJson as send, tokenStatus } from './http.mjs'
import { allowedClient } from '../loopback.mjs'
import { EvidenceIndex, evidencePath } from './evidence-index.mjs'

const keys=new Set(['q','run','revision','kind','worker'])

function queryFor(url) {
  const seen=new Set()
  for (const key of url.searchParams.keys()) {
    if (!keys.has(key) || seen.has(key)) return null
    seen.add(key)
  }
  return seen.has('q')?Object.fromEntries(url.searchParams):null
}

export function platformEvidenceHandler(root,token=()=>process.env.PROOFSHIFT_PLATFORM_TOKEN) {
  return (req,res,next) => {
    const url=new URL('http://local'+(req.url?.startsWith('/')?req.url:'/'))
    if (url.pathname!=='/api/platform/evidence') return next()
    if (!allowedClient(req)) return send(res,403,{error:'Use the local loopback server.'})
    if (req.method!=='GET') return send(res,405,{error:'Evidence search is read-only.'})
    const status=tokenStatus(req,token())
    if (status!==200) return send(res,status,{error:status===503?'Local search access is not configured.':'Enter the local operator token.'})
    const params=queryFor(url)
    if (!params) return send(res,400,{error:'Supply a query and optional run or revision filters.'})
    let index
    try {
      const path=evidencePath(root)
      if (!path) return send(res,503,{error:'Create the local evidence index first.'})
      index=new EvidenceIndex(path,{readOnly:true})
      const {q,...filters}=params
      return send(res,200,index.search(q,filters))
    } catch (error) {
      if (index && error.code==='ERR_ASSERTION')
        return send(res,400,{error:'Use 1–12 search terms and a valid run ID or full revision.'})
      return send(res,500,{error:'Local evidence index is unavailable.'})
    } finally {
      index?.close()
    }
  }
}

export function platformEvidencePlugin(root=process.cwd(),token) {
  const handler=platformEvidenceHandler(root,token)
  return {name:'proofshift-platform-evidence',
    configureServer:server=>{server.middlewares.use(handler)},
    configurePreviewServer:server=>{server.middlewares.use(handler)}}
}
