const loopback=new Set(['127.0.0.1','::1'])
const hostPattern=/^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/

export function allowedClient(req) {
  const {host,origin}=req.headers
  const remoteAddress=req.socket.remoteAddress?.replace(/^::ffff:/,'')
  return loopback.has(remoteAddress) && hostPattern.test(host) &&
    (origin===undefined || origin===(req.socket.encrypted?'https://':'http://')+host)
}
