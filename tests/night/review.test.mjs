import test from 'node:test'
import assert from 'node:assert/strict'
import { candidateFiles, review } from '../../engine/review.mjs'
import { repository } from '../../sponsors/sonar.mjs'

const head = 'a'.repeat(40), base = 'b'.repeat(40)
const hashes = ['1'.repeat(64), '2'.repeat(64)]
const good = () => ({
  repair:{status:'local-pass', hashes},
  checkout:{head, clean:true, files:Object.fromEntries(candidateFiles.map((f, i) => [f, hashes[i]]))},
  main:{sha:base, analysis:{key:'main-analysis'}, decision:'passed'},
  candidate:{repository, project:'Ashwath-Raj_Rockerzz-Night-Shift', head, checkout:head, base,
    analysis:{key:'pr-analysis'}, decision:'passed'},
  decision:{head, approved:true, by:'reviewer'},
  merged:{contains:true},
})

test('every stage proven in order reaches merged, never activated', () => {
  assert.deepEqual(review(good()), {stage:'merged', holds:[], activated:false})
  const {decision:_d, merged:_m, ...rest} = good()
  assert.equal(review(rest).stage, 'quality-approved')
  assert.equal(review({...rest, candidate:null}).stage, 'tested')
})

for (const [name, change, stage] of [
  ['one changed byte', e => { e.checkout.files[candidateFiles[0]] = '3'.repeat(64) }, 'proposed'],
  ['dirty checkout', e => { e.checkout.clean = false }, 'proposed'],
  ['failed local repair', e => { e.repair.status = 'held' }, 'proposed'],
  ['different PR head', e => { e.candidate.head = 'c'.repeat(40) }, 'tested'],
  ['checkout differs from verdict', e => { e.candidate.checkout = 'c'.repeat(40) }, 'tested'],
  ['stale base', e => { e.candidate.base = 'c'.repeat(40) }, 'tested'],
  ['other project', e => { e.candidate.project = 'other' }, 'tested'],
  ['missing main evidence', e => { e.main = null }, 'tested'],
  ['main without an analysis', e => { delete e.main.analysis }, 'tested'],
  ['failing main gate', e => { e.main.decision = 'failed' }, 'tested'],
  ['unverified main', e => { e.main = {decision:'unverified', error:'timeout'} }, 'tested'],
  ['reused main analysis', e => { e.candidate.analysis.key = 'main-analysis' }, 'tested'],
  ['failed gate', e => { e.candidate.decision = 'failed' }, 'tested'],
  ['unverified check', e => { e.candidate.decision = 'unverified' }, 'tested'],
  ['approval of another head', e => { e.decision.head = 'c'.repeat(40) }, 'quality-approved'],
  ['changes requested', e => { e.decision.approved = false }, 'quality-approved'],
  ['not merged', e => { e.merged = null }, 'human-approved'],
]) test('holds on ' + name, () => {
  const evidence = good()
  change(evidence)
  const result = review(evidence)
  assert.equal(result.stage, stage)
  assert.equal(result.holds.length, 1)
  assert.equal(result.activated, false)
})
