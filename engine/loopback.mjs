const loopback=new Set(['127.0.0.1','::1','::ffff:127.0.0.1'])
const hostPattern=/^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/

export function allowedClient(req) {
  const {host,origin}=req.headers
  return loopback.has(req.socket.remoteAddress) && hostPattern.test(host) &&
    (origin===undefined || origin===(req.socket.encrypted?'https://':'http://')+host)
}
