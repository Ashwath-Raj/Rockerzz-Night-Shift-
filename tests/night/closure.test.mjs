import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { store } from '../../engine/store.mjs'
import { closeRun, sampleEveryMs } from '../../engine/night.mjs'
import { profile } from '../../engine/release.mjs'
import { advance, context } from './crash-worker.mjs'

// Builds a complete, isolated qualifying record without waiting six hours.
// Each case starts from a fresh directory; nothing here touches runs/.
const id = 'qualification-Close1'
const minutes = 362
async function evidence(change = {}) {
  const root = store(mkdtempSync(join(tmpdir(),'proofshift-close-')))
  const ctx = context(id)
  const {campaign,environment} = profile(false)
  const verdict = {main:{observedAt:new Date().toISOString(),sha:'a'.repeat(40)},candidate:null}
  root.save('release.json',{manifest:{campaign,environment}})
  root.save('start.json',{id,release:ctx.release,revision:'a'.repeat(40)})
  root.save('preflight.json',{ctx,verdict,checked:3354})
  root.save('final-gates.json',verdict)
  const wall = Date.now()-minutes*sampleEveryMs, mono = 1000
  const sample = k => ({wall:wall+k*sampleEveryMs,mono:mono+k*sampleEveryMs,bytes:2**40,ac:true})
  root.log('interval.started',{...sample(0),release:ctx.release})
  for (let k=1; k<=minutes; k++) if (!change.skip?.includes(k)) root.log('interval.sampled',{...sample(k),...change.sample?.(k)})
  const progress = await advance(root,ctx)
  const result = {id,release:ctx.release,status:'window-complete',qualified:true,resumed:false,
    revision:'a'.repeat(40),elapsedMs:minutes*sampleEveryMs,rounds:progress.rounds,checked:progress.checked}
  return {root,progress,result}
}

test('a complete durable record qualifies and agrees with its own samples', async () => {
  const {root,progress,result} = await evidence()
  assert.equal(closeRun(root,progress,result).qualified,true)
  assert.ok(root.has('result.json'))
})

const cases = {
  'fabricated elapsed time':async () => { const e = await evidence(); e.result.elapsedMs += 1; return e },
  'missing final gate':async () => { const e = await evidence(); e.root.write('final-gates.json','null'); return e },
  'changed final gate':async () => { const e = await evidence(); e.root.save('final-gates.json',{main:{observedAt:new Date().toISOString(),sha:'b'.repeat(40)},candidate:null}); return e },
  'missing receipt':async () => { const e = await evidence(); e.root.child('campaign-0').write('part-0.json','{}'); return e },
  'missing checkpoint':async () => { const e = await evidence(); e.root.child('campaign-0').write('checkpoint.json','{}'); return e },
  'missing start':async () => { const e = await evidence(); e.root.save('start.json',{id,release:'2'.repeat(64)}); return e },
  'interval gap':async () => evidence({skip:[100,101,102]}),
  'power loss sample':async () => evidence({sample:k => k === 200 ? {ac:false} : {}}),
  'wall clock jump':async () => evidence({sample:k => k > 300 ? {wall:Date.now()+3600000+k} : {}}),
  'resumed interval':async () => { const e = await evidence(); e.root.log('recovery.started',{}); return e },
  'second interval':async () => { const e = await evidence(); e.root.log('interval.started',{wall:1,mono:1}); return e },
  'short window':async () => evidence({skip:Array.from({length:10},(_,i) => minutes-i)}),
  'inflated totals':async () => { const e = await evidence(); e.result.checked += 1; e.progress = {...e.progress,checked:e.progress.checked+1}; return e },
}

for (const [name,make] of Object.entries(cases)) test('zero credit for ' + name, async () => {
  const {root,progress,result} = await make()
  assert.throws(() => closeRun(root,progress,result))
  assert.ok(!root.has('result.json'))
})
