import { signedRefundEvent } from './stripe.mjs'

const maxBytes=65536

async function readBody(req) {
  const chunks=[]
  let size=0
  for await (const chunk of req) {
    size+=chunk.length
    if (size>maxBytes) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

function send(res,status,result) {
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'})
  res.end(JSON.stringify(result))
}

export function sandboxWebhook(client,secret,ledger) {
  return async (req,res)=>{
    if (req.url!=='/stripe/sandbox') return send(res,404,{error:'unknown route'})
    if (req.method!=='POST') return send(res,405,{error:'use POST'})
    if (req.socket.remoteAddress!=='127.0.0.1') return send(res,403,{error:'local endpoint only'})
    const signature=req.headers['stripe-signature']
    if (typeof signature!=='string' || signature.length>2048) return send(res,400,{error:'missing signature'})
    let event
    try {
      const body=await readBody(req)
      if (!body) return send(res,413,{error:'event body too large'})
      event=signedRefundEvent(client,body,signature,secret)
    } catch { return send(res,400,{error:'invalid sandbox event'}) }
    if (!event) return send(res,200,{ignored:true})
    try { return send(res,200,ledger.ingest(event)) }
    catch { return send(res,503,{error:'event held for reconciliation'}) }
  }
}
