import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { cycle, reconcile } from '../../engine/frontier.mjs'
import { closeRun, monitor, outcome } from '../../engine/night.mjs'
import { partitions } from '../../engine/campaign.mjs'
import { model } from '../../engine/team.mjs'
import { repository } from '../../sponsors/sonar.mjs'
import { assertRelease, dependencyDigest, parseCommand, profile } from '../../engine/release.mjs'
import { fingerprint } from '../../engine/identity.mjs'
import { withRun } from '../../engine/runs.mjs'
import { advance, context, empty } from './crash-worker.mjs'

function directory(t) {
  const base = mkdtempSync(join(tmpdir(),'proofshift-test-'))
  t.after(() => rmSync(base,{recursive:true,force:true}))
  return base
}

const fresh = {mode:'qualification'}
const resume = id => ({mode:'resume',id})

test('isolated runs, exclusive active writer, explicit safe IDs and immutable closure', async t => {
  const base = directory(t)
  const first = await withRun(base,fresh,async (root,id) => {
    await assert.rejects(withRun(base,fresh,assert.fail),/active/)
    await assert.rejects(withRun(base,resume(id),assert.fail),/active/)
    root.save('interrupted.json',{id})
    return id
  })
  const second = await withRun(base,fresh,(root,id) => {
    const child = root.child('campaign-0')
    root.save('result.json',{id})
    for (const write of [() => root.save('result.json',{}), () => root.log('again'),
      () => child.save('progress.json',{}), () => root.child('campaign-1')])
      assert.throws(write,/closed/)
    return id
  })
  assert.notEqual(first,second)
  await assert.rejects(withRun(base,resume(second),assert.fail),/closed/)
  symlinkSync(first,join(base,'qualification-ABCabc'))
  for (const id of [undefined,first+'/..','../'+first,'qualification-ABCabc','qualification-000000'])
    await assert.rejects(withRun(base,resume(id),assert.fail))
  await withRun(base,resume(first),(root,id,resumed) => {
    assert.ok(resumed)
    assert.deepEqual(root.read('interrupted.json'),{id})
  })
  for (const args of [['resume'],['qualify'],['qualify','pr','-1','a'.repeat(40)],['smoke','id']])
    assert.throws(() => parseCommand(args))
  assert.equal(parseCommand(['qualify','pr','7','a'.repeat(40)]).target.number,7)
})

test('canonical release rejects changed sources, dependencies, model, configuration and extra fields', t => {
  const dir = directory(t)
  const file = join(dir,'lib.js')
  writeFileSync(file,'first')
  const installed = dependencyDigest(dir)
  writeFileSync(file,'second')
  const changed = dependencyDigest(dir)
  assert.notEqual(installed,changed)
  symlinkSync(file,join(dir,'internal'))
  assert.notEqual(dependencyDigest(dir),changed)
  symlinkSync(process.execPath,join(dir,'outside'))
  assert.throws(() => dependencyDigest(dir),/Unpinned/)
  assert.equal(fingerprint({a:1,b:{d:2,c:3}}),fingerprint({b:{c:3,d:2},a:1}))
  for (const invalid of [undefined,NaN,Infinity,{x:undefined}]) assert.throws(() => fingerprint(invalid))
  const hash = 'd'.repeat(64)
  const manifest = {schema:1,source:{repository,commit:'a'.repeat(40),tree:'b'.repeat(40),files:hash},
    installed,target:{kind:'main'},expectedMain:'a'.repeat(40),lock:hash,model:{name:model,digest:hash},
    ...profile(false),key:hash,test:hash,omega:{core:'1.8.1',memory:'1.8.1',sdk:'1.8.1'},
    tirion:{version:'tirion 0.5.0.983+a793bae22837',sha256:hash}}
  const saved = {manifest,digest:fingerprint(manifest)}
  const id = 'qualification-ABC123'
  const start = {id,at:new Date().toISOString(),release:saved.digest,revision:manifest.source.commit}
  assertRelease(saved,structuredClone(saved),start,id)
  for (const patch of [{source:{...manifest.source,commit:'b'.repeat(40)}},{source:{...manifest.source,tree:'c'.repeat(40)}},
    {installed:changed},{lock:'changed'},{model:{digest:'c'}},{campaign:{width:1}},{key:'changed'},{test:'changed'}]) {
    const next = {...manifest,...patch}
    assert.throws(() => assertRelease(saved,{manifest:next,digest:fingerprint(next)},start,id))
  }
  for (const invalid of [{...manifest,key:'bad'},{...manifest,extra:1},{...manifest,model:{}},
    {...manifest,campaign:{width:6}},{...manifest,target:{kind:'other'}}]) {
    const malformed = {manifest:invalid,digest:fingerprint(invalid)}
    assert.throws(() => assertRelease(malformed,malformed,{...start,release:malformed.digest},id))
  }
  assert.throws(() => assertRelease({...saved,extra:true},saved,start,id))
  assert.throws(() => assertRelease(saved,saved,{...start,revision:'stale'},id))
  assert.throws(() => assertRelease(saved,saved,start,'other'))
})

for (const [when,file] of [['after-rename','part-0.json'],['before-rename','checkpoint.json'],
  ['after-rename','progress.json'],['before-rename','result.json'],['after-rename','result.json']]) {
  test('SIGKILL '+when+' '+file+' reconciles exactly once', async t => {
    const base = directory(t)
    const child = spawnSync(process.execPath,['tests/night/crash-worker.mjs',base,when,file],{timeout:30000})
    assert.equal(child.signal,'SIGKILL',String(child.stderr))
    const [id] = readdirSync(base)
    if (file === 'result.json' && when === 'after-rename') {
      const before = readFileSync(join(base,id,file),'utf8')
      await assert.rejects(withRun(base,resume(id),assert.fail),/closed/)
      assert.equal(readFileSync(join(base,id,file),'utf8'),before)
      return
    }
    await withRun(base,resume(id),async root => {
      const ctx = context(id)
      let progress = reconcile(root,ctx)
      const state = root.child('campaign-0')
      if (when === 'before-rename') {
        const dir = file === 'result.json' ? root.dir : state.dir
        assert.ok(readdirSync(dir).some(n => n.startsWith(file+'.') && n.endsWith('.tmp')))
      }
      if (progress.rounds === 0) progress = await advance(root,ctx,assert.fail)
      assert.equal(progress.cursor.shared,1)
      assert.equal(progress.checked,107328)
      assert.deepEqual(reconcile(root,ctx),progress)
      assert.deepEqual(reconcile(root,ctx),progress)
      assert.equal(root.events().filter(e => e.event === 'campaign.completed').length,1)
      assert.equal(state.events().filter(e => e.event === 'partition.committed').length,1)
      if (file === 'result.json') {
        const intent = root.read('closing.json')
        const result = closeRun(root,progress,{...intent,resumed:true,qualified:false,status:'recovery-complete',elapsedMs:0})
        assert.equal(root.read('closing.json').status,'smoke-passed')
        assert.equal(root.read('result.json').qualified,false)
        assert.throws(() => closeRun(root,progress,result),/closed/)
      }
    })
  })
}

test('incomplete receipts and cached Omega summaries cannot advance the frontier', async t => {
  const base = directory(t)
  await withRun(base,fresh,async (root,id) => {
    const ctx = context(id)
    const state = root.child('campaign-0')
    state.save('part-0.json',{family:'shared',part:0,violation:null,checked:1})
    await assert.rejects(advance(root,ctx,assert.fail),/Invalid partition/)
    assert.ok(!root.has('progress.json'))
    assert.equal(state.read('part-0.json').checked,1)
  })
  await withRun(base,fresh,async (root,id) => {
    const ctx = context(id)
    await assert.rejects(advance(root,ctx,() => ({status:'inconclusive',violation:null})))
    await assert.rejects(advance(root,ctx),/held/)
    assert.ok(!root.has('progress.json'))
  })
  await withRun(base,fresh,async (root,id) => {
    const ctx = context(id)
    await advance(root,ctx)
    const state = root.child('campaign-0')
    const checkpoint = state.read('checkpoint.json')
    checkpoint.state.nodes.audit.content = JSON.stringify({family:'shared',first:0,count:1,histories:1})
    state.save('checkpoint.json',checkpoint)
    await assert.rejects(cycle(root,ctx,empty(),assert.fail,() => {}))
    assert.throws(() => reconcile(root,ctx))
    assert.equal(root.read('progress.json').rounds,1)
  })
})

test('failed checkpoints, out-of-range receipts and duplicate events hold the frontier', async t => {
  const base = directory(t)
  for (const tamper of [
    state => state.save('part-1.json',state.read('part-0.json')),
    state => state.log('partition.committed',{id:0}),
    state => state.log('partition.committed',{id:1}),
    state => {
      const checkpoint = state.read('checkpoint.json')
      checkpoint.state.nodes.audit.ok = false
      state.save('checkpoint.json',checkpoint)
    },
    state => {
      const checkpoint = state.read('checkpoint.json')
      checkpoint.state.nodes.final = '{}'
      state.save('checkpoint.json',checkpoint)
    },
    state => writeFileSync(state.path('events.jsonl'),'{"event":'),
  ]) {
    await withRun(base,fresh,async (root,id) => {
      const ctx = context(id)
      await advance(root,ctx)
      tamper(root.child('campaign-0'))
      assert.throws(() => reconcile(root,ctx))
      await assert.rejects(advance(root,ctx),/Stale frontier/)
      assert.equal(root.read('progress.json').rounds,1)
    })
  }
})

test('even a direct closure cannot qualify a short, empty or resumed interval', async t => {
  await withRun(directory(t),fresh,async (root,id) => {
    const progress = await advance(root,context(id))
    const result = {id,rounds:1,checked:progress.checked,status:'window-complete',
      qualified:true,resumed:false,elapsedMs:21660000}
    for (const change of [{resumed:true},{elapsedMs:21659999},{checked:1},{id:'smoke-abc123'}])
      assert.throws(() => closeRun(root,progress,{...result,...change}))
    assert.throws(() => closeRun(root,empty(),{...result,checked:0,rounds:0}))
    assert.ok(!root.has('closing.json'))
  })
})

test('duration, recovery, sleep, AC, disk and exhaustion cannot be interchanged', () => {
  const campaign = {requiredMs:21600000,marginMs:60000,smokeRounds:2}
  const ctx = {smoke:false,resumed:false,campaign}
  const done = {elapsedMs:21660000,fault:null}
  const progress = {...empty(),rounds:1,checked:107328,cursor:{...empty().cursor,shared:1}}
  assert.equal(outcome({...done,elapsedMs:21659999},progress,ctx),'running')
  assert.equal(outcome(done,empty(),ctx),'running')
  assert.equal(outcome(done,progress,ctx),'window-complete')
  assert.equal(outcome(done,progress,{...ctx,resumed:true}),'recovery-complete')
  assert.equal(outcome(done,{cursor:{shared:partitions,split:partitions,boundary:partitions}},ctx),'exhausted')
  const env = {minimumBytes:5,launchBytes:7,maxGapMs:30000}
  const start = {bytes:8,ac:true,wall:100,mono:100}
  for (const [change,reason] of [[{ac:false},'power-interrupted'],[{bytes:4},'low-space'],
    [{wall:40000},'clock-gap'],[{wall:40000,mono:40000},'clock-gap'],[{wall:99},'clock-gap']]) {
    const observe = monitor(env,start)
    assert.equal(observe({...start,...change}).fault,reason)
    assert.equal(outcome({...done,fault:observe(start).fault},empty(),ctx),reason)
  }
  assert.equal(monitor(env,{...start,bytes:6})(start).fault,'low-space')
  assert.equal(monitor(env,{...start,ac:false})(start).fault,'power-interrupted')
  assert.equal(monitor(env,start)({...start,bytes:NaN}).fault,'invalid-sample')
  assert.equal(monitor(env,start)({...start,wall:30101,mono:30100}).fault,'clock-gap')
})
