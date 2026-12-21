import assert from 'node:assert/strict'
import { readFileSync, statSync, statfsSync } from 'node:fs'
import { families, partitions } from './campaign.mjs'
import { cycle, reconcile } from './frontier.mjs'
import { buildRelease, assertRelease, parseCommand, profile, testFile } from './release.mjs'
import { withRun } from './runs.mjs'
import { verify } from './verification.mjs'
import { refundKey } from '../apps/payments/key.mjs'
import { repository, verifyCandidate, verifyMain } from '../sponsors/sonar.mjs'

// The kernel writes exactly 0 or 1; anything else means the telemetry itself is broken.
// A bridged file (WSL has no /sys power supply) must also be fresh, or a dead bridge
// would keep reporting mains power.
export function acOnline(path, maxAgeMs = 30000) {
  const value = readFileSync(path,'utf8').trim()
  if (value !== '0' && value !== '1') throw new Error('Unreadable AC telemetry at '+path)
  if (!path.startsWith('/sys/') && Date.now()-statSync(path).mtimeMs > maxAgeMs)
    throw new Error('Stale AC telemetry at '+path)
  return value === '1'
}

function sample(root, env) {
  const disk = statfsSync(root.dir)
  return {wall:Date.now(), mono:Number(process.hrtime.bigint()/1000000n),
    bytes:disk.bavail*disk.bsize, ac:acOnline(env.power)}
}

// A fault is sticky even if the next sample looks healthy. Sample during
// inference as well as between rows of the synchronous replay.
export function monitor(env, start) {
  let previous = start
  let fault = start.bytes < env.launchBytes ? 'low-space' : null
  if (start.ac !== true) fault ||= 'power-interrupted'
  if (![start.bytes,start.wall,start.mono].every(Number.isSafeInteger)) fault ||= 'invalid-sample'
  function observe(now) {
    const elapsedMs = now.mono-start.mono
    if (![now.bytes,now.wall,now.mono].every(Number.isSafeInteger)) fault ||= 'invalid-sample'
    if (now.ac !== true) fault ||= 'power-interrupted'
    if (now.bytes < env.minimumBytes) fault ||= 'low-space'
    if (now.wall < previous.wall || now.mono < previous.mono ||
        now.mono-previous.mono > env.maxGapMs || now.wall-previous.wall > env.maxGapMs ||
        Math.abs(now.wall-start.wall-elapsedMs) > env.maxGapMs) fault ||= 'clock-gap'
    previous = now
    return {fault,elapsedMs}
  }
  return observe
}

export function outcome({fault,elapsedMs}, progress, {smoke,resumed,campaign}) {
  if (fault) return fault
  if (Object.values(progress.cursor).every(c => c === partitions)) return 'exhausted'
  if (resumed) return 'recovery-complete'
  if (smoke) return progress.rounds >= campaign.smokeRounds ? 'smoke-passed' : 'running'
  return progress.rounds > 0 && progress.checked > 0 && Number.isSafeInteger(elapsedMs) &&
    elapsedMs >= campaign.requiredMs + campaign.marginMs ? 'window-complete' : 'running'
}

function report(progress, result) {
  return ['# ProofShift morning report','',
    'Run '+result.id+' — '+result.status,'',
    'Pinned revision '+result.revision,'',
    progress.checked.toLocaleString('en-US')+' completed histories over '+progress.rounds+' Omega campaigns.',
    'Current process interval in seconds — '+Math.floor(result.elapsedMs/1000),'',
    '| Family | Completed partitions |','| --- | ---: |',
    ...families.map(name=>'| '+name+' | '+progress.cursor[name]+' |'),
    '', 'Only a fresh window-complete result in result.json qualifies. Recovery never extends a window.',
    'The run covers the modeled in-memory ledger and bounded retry grammar. No payments were sent.',
    '', '[Campaign events](events.jsonl) · [Frontier](progress.json) · [Run metadata](start.json)',''].join('\n')
}

// Durable clock samples let closure rebuild the interval from the run's own
// files. Allow one missed sample plus the monitor's gap.
export const sampleEveryMs = 60000

// A qualifying result is rebuilt from evidence: one fresh interval, regular
// healthy samples, final gates matching the preflight and a frontier
// reconciled from receipts. Caller totals and elapsed time must agree.
// shortcut: work throughout is checked as a completed round after the window,
// not a per-hour rate; add a rate bound if rounds can stall mid-window.
export function qualifyingEvidence(root) {
  const start = root.read('start.json')
  const {environment:env, campaign} = root.read('release.json').manifest
  const preflight = root.read('preflight.json')
  checkPreflight(preflight,preflight.ctx,root.read('final-gates.json'),3354)
  assert.equal(preflight.ctx.release,start.release,'Preflight is for another release')
  const events = root.events()
  assert.ok(!events.some(e => e.event.startsWith('recovery.')),'Resumed run')
  const starts = events.filter(e => e.event === 'interval.started')
  assert.equal(starts.length,1,'Exactly one fresh interval')
  const [first] = starts
  assert.equal(first.release,start.release)
  const samples = [first,...events.filter(e => e.event === 'interval.sampled')]
  samples.slice(1).forEach((now,i) => {
    const before = samples[i]
    assert.ok(now.mono > before.mono && now.wall >= before.wall &&
      now.mono-before.mono <= 2*sampleEveryMs+env.maxGapMs,'Interval gap')
    assert.ok(Math.abs(now.wall-first.wall-(now.mono-first.mono)) <= env.maxGapMs,'Clock disagreement')
    assert.ok(now.ac === true && now.bytes >= env.minimumBytes,'Fault during interval')
  })
  const elapsedMs = samples.at(-1).mono-first.mono
  assert.ok(elapsedMs >= campaign.requiredMs+campaign.marginMs,'Short interval')
  const progress = reconcile(root,preflight.ctx)
  assert.ok(Date.parse(progress.last.finishedAt) >= first.wall+campaign.requiredMs,'Work ended before the window')
  return {elapsedMs,progress,release:start.release}
}

export function closeRun(root, progress, result) {
  if (root.has('result.json')) throw new Error('Run already closed')
  assert.equal(result.qualified,result.status === 'window-complete')
  assert.equal(result.rounds,progress.rounds)
  assert.equal(result.checked,progress.checked)
  if (result.qualified) {
    assert.equal(result.resumed,false)
    assert.match(result.id,/^qualification-[a-zA-Z0-9]{6}$/)
    assert.equal(outcome(result,progress,profile(false)), 'window-complete')
    const evidence = qualifyingEvidence(root)
    assert.equal(result.elapsedMs,evidence.elapsedMs,'Elapsed time differs from samples')
    assert.equal(result.release,evidence.release,'Release differs from start')
    assert.deepEqual(progress,evidence.progress,'Frontier differs from receipts')
  }
  if (result.resumed) assert.ok(!result.qualified && result.status !== 'smoke-passed')
  if (root.has('closing.json')) {
    assert.ok(result.resumed)
    const prior = root.read('closing.json')
    for (const k of ['id','release','rounds','checked']) assert.equal(prior[k],result[k])
    if (!['window-complete','smoke-passed','recovery-complete'].includes(prior.status))
      result = {...result,status:prior.status}
  } else root.save('closing.json',result)
  root.log(result.resumed ? 'recovery.closing' : 'run.closing',result)
  root.write(result.resumed ? 'recovery.md' : 'report.md',report(progress,result))
  // Last write is the only closure marker. An earlier intent is never success.
  root.save('result.json',result)
  return result
}

export async function gates(manifest, read) {
  const {source,target,expectedMain} = manifest
  assert.equal(source.repository,repository)
  assert.match(expectedMain,/^[0-9a-f]{40}$/)
  const main = await verifyMain(expectedMain,read)
  assert.equal(main.decision,'passed','Main gate held')
  if (target.kind === 'main') assert.equal(main.sha,source.commit)
  if (target.kind === 'pr') {
    assert.equal(target.base,main.sha)
    const candidate = await verifyCandidate({repository:source.repository,number:target.number,
      base:main.sha,head:source.commit,checkout:source.commit},read)
    assert.notEqual(candidate.analysis.key,main.analysis.key)
    assert.equal(candidate.decision,'passed','Candidate gate held')
    return {main,candidate}
  }
  assert.ok(['main','smoke'].includes(target.kind))
  return {main,candidate:null}
}

// Only the read time may vary. A different analysis, check, gate or revision
// must not silently replace the evidence used at launch.
export function checkPreflight(prior, ctx, verdict, checked) {
  assert.deepEqual(prior.ctx,ctx)
  assert.equal(prior.checked,checked)
  for (const key of ['main','candidate']) {
    const saved = prior.verdict[key]
    const current = verdict[key]
    if (current === null) assert.equal(saved,null)
    else {
      assert.equal(new Date(saved.observedAt).toISOString(),saved.observedAt)
      assert.deepEqual({...saved,observedAt:current.observedAt},current,'Changed '+key+' evidence')
    }
  }
}

async function interval(root, ctx, release, resumed, progress) {
  const {manifest,digest} = release
  const {environment:env,campaign,source,target} = manifest
  const smoke = target.kind === 'smoke'
  const start = sample(root,env)
  const observe = monitor(env,start)
  let reading = observe(start)
  let logged = start.mono
  const tick = () => {
    try {
      const now = sample(root,env)
      reading = observe(now)
      if (now.mono-logged >= sampleEveryMs) { root.log('interval.sampled',now); logged = now.mono }
    }
    catch { reading = observe({...start, ac:false}) }
  }
  const poll = () => {
    tick()
    if (reading.fault) throw new Error(reading.fault)
  }
  const timer = setInterval(tick,1000)
  let status = reading.fault || 'running'
  try {
    root.log(resumed ? 'recovery.started' : 'interval.started',{...start, release:digest})
    if (status === 'running' && (root.has('closing.json') || (smoke && progress.rounds >= campaign.smokeRounds)))
      status = outcome(reading,progress,{smoke,resumed,campaign})
    while (status === 'running') {
      poll()
      if (Object.values(progress.cursor).every(c => c === partitions)) { status='exhausted'; break }
      progress = await cycle(root,ctx,progress,poll)
      tick()
      status = outcome(reading,progress,{smoke,resumed,campaign})
      if (progress.rounds%10 === 0 && status === 'running')
        root.write('report.md',report(progress,{id:ctx.id,status,revision:source.commit,...reading}))
    }
    if (['smoke-passed','window-complete','recovery-complete'].includes(status)) {
      assert.deepEqual(await buildRelease(target),release,'Release changed during run')
      if (status === 'window-complete') {
        const verdict = await gates(manifest)
        root.save('final-gates.json',verdict)
        checkPreflight(root.read('preflight.json'),ctx,verdict,3354)
      }
      assert.deepEqual(reconcile(root,ctx),progress)
      tick()
      status = reading.fault || status
    }
  } catch (error) {
    status = reading.fault || 'held'
    console.error(error.message)
    progress = reconcile(root,ctx)
  } finally {
    clearInterval(timer)
  }
  // The closing sample is durable, so the elapsed time below can be rebuilt.
  let last
  try { last = sample(root,env) } catch { last = {...start, ac:false} }
  reading = observe(last)
  root.log('interval.sampled',last)
  if (reading.fault) status = reading.fault
  return closeRun(root,progress,{id:ctx.id, status, revision:source.commit, release:digest,
    elapsedMs:reading.elapsedMs, at:new Date().toISOString(), rounds:progress.rounds,
    checked:progress.checked, resumed, qualified:!resumed && !smoke && status === 'window-complete'})
}

export async function overnight(root, id, resumed, target) {
  if (root.has('result.json')) throw new Error('Run already closed')
  const saved = resumed && root.read('release.json')
  const release = await buildRelease(resumed ? saved.manifest.target : target)
  const {manifest,digest} = release
  // Refuse before anything is written: a run that starts off mains power cannot qualify.
  if (!acOnline(manifest.environment.power)) throw new Error('Not on AC power; refusing to launch')
  if (resumed) {
    assertRelease(saved,release,root.read('start.json'),id)
    root.events()
  } else {
    root.save('release.json',release)
    root.save('start.json',{id,release:digest,at:new Date().toISOString(),revision:manifest.source.commit})
  }
  const verdict = await gates(manifest)
  const test = verify(refundKey,JSON.parse(readFileSync(testFile,'utf8')))
  assert.equal(test.checked,3354)
  const initial = Number(verdict.main.measures.vulnerabilities)>0 ? 'boundary' : 'shared'
  const ctx = {id, release:digest, initial, width:manifest.campaign.width}
  if (root.has('preflight.json')) {
    checkPreflight(root.read('preflight.json'),ctx,verdict,test.checked)
  } else {
    assert.ok(!root.has('progress.json') && !root.has('campaign-0'), 'Missing preflight')
    root.save('preflight.json',{ctx,verdict,checked:test.checked})
  }
  const progress = reconcile(root,ctx)
  root.log('preflight.passed',{resumed,checked:test.checked,main:verdict.main.sha,
    candidate:verdict.candidate?.head ?? null,scope:manifest.target.kind,initial})
  return interval(root,ctx,release,resumed,progress)
}

if (import.meta.main) {
  process.umask(0o077)
  const command = parseCommand(process.argv.slice(2))
  const result = await withRun('runs/local',command,(root,id,resumed) => {
    console.log('Evidence',root.dir)
    return overnight(root,id,resumed,command.target)
  })
  console.log(JSON.stringify(result))
  if (!['smoke-passed','window-complete','recovery-complete'].includes(result.status)) process.exitCode=1
}
