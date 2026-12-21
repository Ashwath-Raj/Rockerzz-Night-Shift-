import assert from 'node:assert/strict'
import { fingerprint } from './identity.mjs'
import { basename } from 'node:path'
import { assertRelease } from './release.mjs'
import { campaign, reconcile } from './frontier.mjs'
import { validateCheckpoint, agentTimeoutMs } from './team.mjs'
import { time, requireVerdict } from './gates.mjs'

export const sampleEveryMs = 60000

function timeline(events, start, manifest) {
  const {environment:env, campaign:plan} = manifest
  const starts = events.filter(e => e.event === 'interval.started')
  assert.equal(starts.length, 1)
  const first = starts[0]
  assert.equal(first.release, start.release)
  assert.ok(time(start.at) <= first.wall)
  assert.ok(!events.some(e => e.event==='run.closing' && (e.qualified!==true || e.status!=='window-complete')))
  assert.ok(!events.some(e => e.resumed || e.event.startsWith('recovery.')))
  const samples = events.filter(e => ['interval.started','interval.sampled'].includes(e.event))
  assert.equal(samples[0], first)
  let previous
  const gap = 2 * sampleEveryMs + env.maxGapMs
  for (const now of samples) {
    assert.ok([now.bytes, now.mono, now.wall].every(Number.isSafeInteger))
    assert.ok(now.ac === true && now.bytes >= (previous ? env.minimumBytes : env.launchBytes))
    assert.ok(Math.abs(time(now.at)-now.wall) <= env.maxGapMs)
    if (previous) {
      assert.ok(now.mono > previous.mono && now.wall >= previous.wall &&
        now.mono-previous.mono <= gap && now.wall-previous.wall <= gap, 'Interval gap')
      assert.ok(Math.abs(now.wall-first.wall-(now.mono-first.mono)) <= env.maxGapMs)
    }
    previous = now
  }
  const elapsedMs = previous.mono-first.mono
  assert.ok(elapsedMs >= plan.requiredMs+plan.marginMs, 'Short interval')
  return {first:first.wall, last:previous.wall, elapsedMs}
}

// An agent request can take its full provider timeout. Allow one further
// sampling period for dispatch/IO. Never count telemetry as productive work.
function workTrace(ctx, manifest, window, completed) {
  let last = window.first
  const seen = new Set()
  function activity(at) {
    assert.ok(at >= last && at <= window.last && at-last <= agentTimeoutMs + sampleEveryMs,
      'Unexplained inactivity between verified work records')
    last = at
  }
  function inspect(state, checkpoint, progress) {
    const round = progress.rounds
    const completion = completed[round]
    validateCheckpoint(checkpoint,checkpoint.state.input,campaign(state,ctx,progress))
    assert.match(checkpoint.id, /^workflow_checkpoint_.+/)
    for (const id of [checkpoint.id,checkpoint.state.nodes.choose.id,checkpoint.state.nodes.review.id]) {
      assert.ok(!seen.has(id),'Reused workflow identity')
      seen.add(id)
    }
    const entries = state.events()
    assert.ok(!entries.some(e => e.event === 'omega.resume' || e.phase === 'failed'))
    const requests = entries.filter(e => e.event === 'agent.request')
    assert.equal(requests.length,2,'Expected two agent calls per successful round')
    assert.ok(requests.every(e => e.model === manifest.model.name))
    const work = entries.filter(e => ['agent.request','partition.committed'].includes(e.event))
    assert.equal(work[0]?.role,'cartographer')
    assert.equal(work.at(-1)?.role,'investigator')
    assert.deepEqual([...new Set(requests.map(e => e.role))],['cartographer','investigator'])
    assert.ok(work.slice(1,-1).some(e => e.event === 'partition.committed'))
    const finished = entries.filter(e => e.event === 'omega.checkpoint' && e.phase === 'finished')
    assert.equal(finished.length,1)
    assert.equal(finished[0].checkpoint,checkpoint.id)
    assert.equal(finished[0].digest,fingerprint(checkpoint))
    assert.deepEqual(finished[0].done,checkpoint.completedNodeIds)
    assert.deepEqual(finished[0].next,[])
    assert.equal(completion?.finishedAt,checkpoint.createdAt)
    for (const event of work) activity(time(event.at))
    activity(time(checkpoint.createdAt))
    activity(time(finished[0].at))
    activity(time(completion.at))
  }
  return {inspect, finish:() => activity(window.last)}
}

export function validateWindow(root, result) {
  const start = root.read('start.json')
  const release = root.read('release.json')
  const {manifest} = release
  assertRelease(release,release,start,basename(root.dir))
  assert.ok(['main','pr'].includes(manifest.target.kind))
  assert.equal(result.id,start.id)
  assert.equal(result.revision,start.revision)
  assert.equal(result.release,start.release)
  assert.equal(result.resumed,false)
  assert.equal(result.qualified,true)
  assert.equal(result.status,'window-complete')
  const events = root.events()
  const window = timeline(events,start,manifest)
  assert.equal(result.elapsedMs,window.elapsedMs)
  assert.ok(time(result.at) >= window.last && time(result.at)-window.last <= manifest.environment.maxGapMs)
  assert.ok(time(result.at)<=Date.now())
  const preflight = root.read('preflight.json')
  const final = root.read('final-gates.json')
  requireVerdict(manifest,preflight.verdict,{from:time(start.at),until:window.first})
  const completed = events.filter(e => e.event === 'campaign.completed')
  assert.ok(completed.length > 0)
  requireVerdict(manifest,final,{from:time(completed.at(-1).at),until:window.last})
  const initial = Number(preflight.verdict.main.measures.vulnerabilities)>0 ? 'boundary' : 'shared'
  const ctx = {id:start.id,release:start.release,initial,width:manifest.campaign.width}
  assert.deepEqual(preflight.ctx,ctx)
  assert.equal(preflight.checked,3354)
  const launches = events.filter(e => e.event === 'preflight.passed')
  assert.equal(launches.length,1)
  const launch = launches[0]
  assert.ok(time(launch.at) <= window.first && time(launch.at) >= time(start.at))
  assert.deepEqual([launch.resumed,launch.scope,launch.initial,launch.main,launch.candidate,launch.checked],
    [false,manifest.target.kind,initial,manifest.expectedMain,preflight.verdict.candidate?.head ?? null,3354])
  const trace = workTrace(ctx,manifest,window,completed)
  const progress = reconcile(root,ctx,trace.inspect)
  trace.finish()
  assert.equal(result.rounds,progress.rounds)
  assert.equal(result.checked,progress.checked)
  assert.ok(time(progress.last.finishedAt) >= window.first+manifest.campaign.requiredMs,'Work ended early')
  return {progress,elapsedMs:window.elapsedMs,release:start.release}
}
