import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// Read-only view of persisted runs for the workbench. The browser names a run
// by ID only; files are picked from a fixed list, symlinks are refused and
// only listed fields leave this module. Nothing here writes.
const sources = {
  campaign:{base:'runs/local', id:/^(smoke|qualification)-[a-zA-Z0-9]{6}$/},
  repair:{base:'.proofshift/repairs', id:/^repair-[a-zA-Z0-9]{6}$/},
}

function file(dir, name) {
  const path = join(dir, name)
  if (!existsSync(path)) return undefined
  if (!lstatSync(path).isFile()) throw new Error('Refused non-file evidence')
  return readFileSync(path, 'utf8')
}
const json = (dir, name) => {
  const raw = file(dir, name)
  return raw === undefined ? undefined : JSON.parse(raw)
}
const scalar = v => typeof v === 'string' ? v.slice(0, 160) : typeof v === 'number' || typeof v === 'boolean' || v === null ? v : undefined

function events(dir) {
  const raw = file(dir, 'events.jsonl')
  if (!raw) return []
  return raw.split('\n').filter(Boolean).flatMap(line => {
    try {
      const {at, event, pid, ...rest} = JSON.parse(line)
      const detail = Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, scalar(v)]).filter(([, v]) => v !== undefined))
      return [{at, event, pid, detail}]
    } catch { return [{at:null, event:'unreadable-line', detail:{}}] }
  })
}

const pick = (value, keys) => value && Object.fromEntries(keys.filter(k => value[k] !== undefined).map(k => [k, value[k]]))

function state(result, timeline, now) {
  if (result) return 'closed'
  const last = Date.parse(timeline.at(-1)?.at)
  if (!Number.isFinite(last)) return 'empty'
  return now - last > 120000 ? 'interrupted' : 'active'
}

function campaign(dir, id, now) {
  const timeline = events(dir)
  const result = json(dir, 'result.json')
  const gates = json(dir, 'final-gates.json') ?? json(dir, 'preflight.json')?.verdict
  const gate = g => pick(g, ['sha', 'decision', 'observedAt', 'number', 'head', 'base'])
  return {id, kind:id.split('-')[0], state:state(result, timeline, now),
    start:pick(json(dir, 'start.json'), ['at', 'release', 'revision']),
    progress:pick(json(dir, 'progress.json'), ['rounds', 'checked', 'cursor', 'next']),
    result:pick(result, ['status', 'qualified', 'resumed', 'elapsedMs', 'rounds', 'checked', 'revision', 'at']),
    gates:gates && {main:gate(gates.main), candidate:gate(gates.candidate)},
    campaigns:readdirSync(dir).filter(n => /^campaign-\d+$/.test(n)).length,
    timeline:timeline.slice(-80), recovered:timeline.some(e => e.event.startsWith('recovery.'))}
}

// Omega's own record: each completed or next step with the agent or tool
// that owns it. Steps not reached yet are not guessed.
function graph(checkpoint) {
  if (!checkpoint) return []
  const nodes = checkpoint.state?.nodes ?? {}
  const owner = id => nodes[id]?.agentId ?? (nodes[id]?.name ? 'tool' : id === 'input' || id === 'final' ? 'omega' : null)
  return [...(checkpoint.completedNodeIds ?? []).map(id => ({id, owner:owner(id), state:'done'})),
    ...(checkpoint.nextNodeIds ?? []).map(id => ({id, owner:null, state:'next'}))]
}

// Accepted bytes are small, validated code and JSON; show them with their
// starting point so a reviewer can read the change.
function diff(dir, name, base) {
  const saved = json(dir, name + '.receipt')
  if (typeof saved?.source !== 'string') return undefined
  return {file:name, before:base, after:saved.source.slice(0, 4096)}
}

function proposal(saved) {
  const p = pick(saved, ['id', 'status', 'activated', 'title', 'from', 'to', 'hypothesis', 'measured', 'benefit', 'costs', 'limitations'])
  return p && {...p, evidence:(saved.evidence ?? []).map(e => pick(e, ['file', 'line', 'event', 'sha256']))}
}

function repair(dir, id, now) {
  const timeline = events(dir)
  const result = json(dir, 'result.json')
  const receipt = name => pick(json(dir, name + '.receipt'), ['hash', 'attempt', 'session', 'cents', 'base'])
  const seed = readFileSync(new URL('../apps/payments/seed.mjs', import.meta.url), 'utf8')
  return {id, kind:'repair', state:json(dir, 'stop.json') && !result ? 'stopped' : state(result, timeline, now),
    task:pick(json(dir, 'task.json'), ['owner', 'scope', 'maxAttempts', 'createdAt']),
    result:pick(result, ['status', 'sonar', 'closedAt']),
    edits:{key:receipt('key.mjs'), test:receipt('retry.test.json')},
    verified:pick(json(dir, 'verified.json'), ['hashes']),
    next:json(dir, 'checkpoint.json')?.nextNodeIds ?? null,
    graph:graph(json(dir, 'checkpoint.json')),
    proposal:proposal(json(dir, 'proposal.json')),
    diffs:[diff(dir, 'key.mjs', seed), diff(dir, 'retry.test.json', '')].filter(Boolean),
    timeline:timeline.slice(-80), recovered:timeline.some(e => e.event === 'omega.resume')}
}

// The fixed bases must be real directories at every level: a linked base could
// expose any folder on the machine.
function baseDir(root, base) {
  let dir = root
  for (const part of base.split('/')) {
    dir = join(dir, part)
    if (!existsSync(dir)) return null
    if (!lstatSync(dir).isDirectory()) throw new Error('Refused linked evidence base')
  }
  return dir
}

export function listRuns(root = process.cwd(), now = Date.now()) {
  return Object.entries(sources).flatMap(([kind, {base, id}]) => {
    const dir = baseDir(root, base)
    if (!dir) return []
    return readdirSync(dir).filter(n => id.test(n) && lstatSync(join(dir, n)).isDirectory()).map(n => {
      try {
        const run = (kind === 'repair' ? repair : campaign)(join(dir, n), n, now)
        const {timeline, graph:_g, diffs:_d, proposal:_p, ...summary} = run
        return {...summary, last:timeline.at(-1)?.at ?? null}
      } catch { return {id:n, kind, state:'unreadable'} }
    })
  }).sort((a, b) => String(b.last).localeCompare(String(a.last)))
}

export function readRun(runId, root = process.cwd(), now = Date.now()) {
  const [kind, source] = Object.entries(sources).find(([, s]) => s.id.test(String(runId))) ?? []
  if (!source) return null
  const base = baseDir(root, source.base)
  if (!base) return null
  const dir = join(base, runId)
  if (!existsSync(dir) || !lstatSync(dir).isDirectory()) return null
  return (kind === 'repair' ? repair : campaign)(dir, runId, now)
}

// Vite plugin: GET /api/evidence/runs and /api/evidence/runs/:id only.
export function evidencePlugin() {
  const handler = (req, res, next) => {
    const url = new URL(req.url, 'http://local')
    if (!url.pathname.startsWith('/api/evidence/')) return next()
    const send = (code, body) => {
      res.statusCode = code
      res.setHeader('content-type', 'application/json')
      res.setHeader('cache-control', 'no-store')
      res.end(JSON.stringify(body))
    }
    if (req.method !== 'GET') return send(405, {error:'read-only'})
    try {
      if (url.pathname === '/api/evidence/runs') return send(200, {runs:listRuns()})
      const match = /^\/api\/evidence\/runs\/([^/]+)$/.exec(url.pathname)
      const run = match && readRun(decodeURIComponent(match[1]))
      return run ? send(200, run) : send(404, {error:'unknown run'})
    } catch {
      return send(500, {error:'unreadable evidence'})
    }
  }
  return {name:'proofshift-evidence',
    configureServer:server => { server.middlewares.use(handler) },
    configurePreviewServer:server => { server.middlewares.use(handler) }}
}
