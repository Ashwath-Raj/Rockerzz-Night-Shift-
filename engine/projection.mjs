import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { allowedClient } from './loopback.mjs'
import { sanitized } from './redact.mjs'
import { summarize } from './moth.mjs'
import { propose } from './proposal.mjs'
import { checkSource, validateKey } from './artifacts.mjs'
import { refundKey as seededKey } from '../apps/payments/seed.mjs'
import { replay } from './simulator.mjs'
import { directory, reader } from './files.mjs'
import { repairProof } from './repair.mjs'
import { qualifyingEvidence } from './night.mjs'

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
  const stat=lstatSync(path)
  if (!stat.isFile() || stat.nlink !== 1) throw new Error('Refused non-file evidence')
  return readFileSync(path, 'utf8')
}
const json = (dir, name) => {
  const raw = file(dir, name)
  return raw === undefined ? undefined : JSON.parse(raw)
}
const scalar = v => typeof v === 'string' ? v.slice(0, 160) : typeof v === 'number' || typeof v === 'boolean' || v === null ? v : undefined

const publicDetail = new Set(['checked','posts','rounds','elapsedMs','attempt','worker','code','signal',
  'hash','digest','sha','role','filename','status','family','part','count','histories','explored','priority','name','gate'])
function events(dir) {
  const raw = file(dir, 'events.jsonl')
  if (!raw) return []
  return raw.split('\n').flatMap((line,index) => {
    if (!line) return []
    try {
      const {at, event, pid, ...rest} = JSON.parse(line)
      const detail = Object.fromEntries(Object.entries(rest).filter(([key])=>publicDetail.has(key)).map(([k, v]) => [k, scalar(v)]).filter(([, v]) => v !== undefined))
      if (typeof event!=='string' || !/^[a-z][a-z.-]{0,60}$/.test(event) || !Number.isFinite(Date.parse(at)))
        throw new Error('Unknown event')
      return [{at, event, pid:typeof pid==='number'?pid:undefined, line:index+1, detail}]
    } catch { return [{at:null, event:'unreadable-line',line:index+1,detail:{}}] }
  })
}

const pick = (value, keys) => value && Object.fromEntries(keys.filter(k => value[k] !== undefined).map(k => [k, value[k]]))

function state(result, timeline, now) {
  if (result) return 'closed'
  const last = Date.parse(timeline.at(-1)?.at)
  if (!Number.isFinite(last)) return 'empty'
  return now - last > 120000 ? 'interrupted' : 'active'
}

function assess(dir,id,result,kind) {
  if (!result) return 'pending'
  if (kind==='repair' && result.status!=='local-pass') return 'failed'
  if (kind!=='repair' && result.qualified!==true)
    return ['smoke-passed','recovery-complete'].includes(result.status)?'not qualified':'held'
  try {
    const source=reader(dir)
    if (kind!=='repair' && (result.id!==id || !id.startsWith('qualification-'))) return 'mismatch'
    if (kind==='repair') repairProof(source,id)
    else {
      qualifyingEvidence(source,result)
      const closing=source.read('closing.json')
      const entries=source.events()
      if (entries.filter(e=>e.event==='run.closing').length!==1) return 'mismatch'
      const last=entries.at(-1)
      if (JSON.stringify(closing)!==JSON.stringify(result) || last.event!=='run.closing' ||
          !Object.keys(result).every(k=>last[k]===result[k])) return 'mismatch'
    }
    return 'verified'
  } catch (error) {
    return error.code==='ENOENT'?'incomplete':'mismatch'
  }
}

function campaign(dir, id, now) {
  const timeline = events(dir)
  const result = json(dir, 'result.json')
  const gates = json(dir,'final-gates.json')
  const preflight = json(dir,'preflight.json')?.verdict
  const integrity = assess(dir,id,result,'campaign')
  const gate = g => pick(g, ['sha', 'decision', 'observedAt', 'number', 'head', 'base'])
  return {id, integrity, preflight:preflight&&{main:gate(preflight.main),candidate:gate(preflight.candidate)}, kind:id.split('-')[0], state:state(result, timeline, now),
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
  try { checkSource(name,saved.source,saved.cents) }
  catch { return {file:name,before:base,after:'[invalid source withheld]'} }
  return {file:name, before:base, after:saved.source.slice(0,4096)}
}

function proposal(dir) {
  const saved=json(dir,'proposal.json')
  if (!saved) return undefined
  try {
    const computed=propose(dir)
    if (saved.id!==computed.id || saved.activated!==false) return undefined
    return computed
  } catch { return undefined }
}

function verifiedLedger(dir) {
  const source = reader(dir)
  const {original} = source.read('witness.json')
  const before = replay(original, seededKey)
  const after = replay(original, validateKey(source.text('key.mjs')))
  return {
    approved: original.approved.reduce((total, row) => total + row.cents, 0),
    steps: before.events.map((row, index) => ({
      event: row.event.type,
      before: row.posted,
      after: after.events[index].posted,
      duplicate: before.violation.eventIndex === row.eventIndex,
    })),
  }
}

function repair(dir, id, now, detail = false) {
  const timeline = events(dir)
  const result = json(dir, 'result.json')
  const receipt = name => pick(json(dir, name + '.receipt'), ['hash', 'attempt', 'session', 'cents', 'base'])
  const seed = readFileSync(new URL('../apps/payments/seed.mjs', import.meta.url), 'utf8')
  const integrity = assess(dir,id,result,'repair')
  return {id, kind:'repair', integrity,
    start:pick(json(dir,'start.json'),['at','revision','release']),
    main:pick(json(dir,'main.json'),['sha','decision','observedAt']), state:json(dir, 'stop.json') && !result ? 'stopped' : state(result, timeline, now),
    task:pick(json(dir, 'task.json'), ['owner', 'scope', 'maxAttempts', 'createdAt']),
    result:pick(result, ['status', 'sonar', 'closedAt']),
    edits:{key:receipt('key.mjs'), test:receipt('retry.test.json')},
    verified:pick(json(dir, 'verified.json'), ['hashes']),
    next:json(dir, 'checkpoint.json')?.nextNodeIds ?? null,
    graph:graph(json(dir, 'checkpoint.json')),
    proposal:proposal(dir),
    ...(detail && integrity==='verified' ? {ledger:verifiedLedger(dir)} : {}),
    diffs:[diff(dir, 'key.mjs', seed), diff(dir, 'retry.test.json', '')].filter(Boolean),
    timeline:timeline.slice(-80), recovered:timeline.some(e => e.event === 'omega.resume')}
}

// The fixed bases must be real directories at every level: a linked base could
// expose any folder on the machine.
function baseDir(root, base) {
  let dir = directory(root)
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
        return sanitized({...summary, last:timeline.at(-1)?.at ?? null})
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
  const run=sanitized(kind === 'repair' ? repair(dir,runId,now,true) : campaign(dir,runId,now))
  const all=sanitized(events(dir))
  return {...run,moth:summarize(run,all)}
}

// Vite plugin: GET /api/evidence/runs and /api/evidence/runs/:id only.
export function evidencePlugin(root = process.cwd()) {
  const handler = (req, res, next) => {
    const url = new URL('http://local'+(req.url?.startsWith('/')?req.url:'/'))
    if (!url.pathname.startsWith('/api/evidence/')) return next()
    const send = (code, body) => {
      res.statusCode = code
      res.setHeader('content-type', 'application/json')
      res.setHeader('cache-control', 'no-store')
      res.end(JSON.stringify(body))
    }
    if (!allowedClient(req)) return send(403, {error:'use the local loopback server'})
    if (req.method !== 'GET') return send(405, {error:'read-only'})
    try {
      if (url.pathname === '/api/evidence/runs') return send(200, {runs:listRuns(root)})
      const match = /^\/api\/evidence\/runs\/([^/]+)$/.exec(url.pathname)
      const run = match && readRun(decodeURIComponent(match[1]),root)
      return run ? send(200, run) : send(404, {error:'unknown run'})
    } catch {
      return send(500, {error:'unreadable evidence'})
    }
  }
  return {name:'proofshift-evidence',
    configureServer:server => { server.middlewares.use(handler) },
    configurePreviewServer:server => { server.middlewares.use(handler) }}
}
