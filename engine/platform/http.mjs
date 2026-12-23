import { createHash, timingSafeEqual } from 'node:crypto'

const tokenPattern=/^[A-Za-z0-9_-]{32,128}$/
const hash=value=>createHash('sha256').update(value).digest()

export function tokenStatus(req,expected) {
  if (!tokenPattern.test(expected)) return 503
  const header=req.headers.authorization
  const token=header?.slice(7)
  return header?.startsWith('Bearer ') && tokenPattern.test(token) &&
    timingSafeEqual(hash(expected),hash(token)) ? 200 : 401
}

export function sendJson(res,status,body) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8',
    'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
  res.end(JSON.stringify(body))
}
