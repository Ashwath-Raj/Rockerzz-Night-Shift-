import test from 'node:test'
import assert from 'node:assert/strict'
import { candidateFiles, review } from '../../engine/review.mjs'
import { repository } from '../../sponsors/sonar.mjs'

import { verdict, head, base, iso } from './evidence-fixtures.mjs'
const hashes = ['1'.repeat(64), '2'.repeat(64)]
function good() {
  const at=Date.now()-10000
  const commit='c'.repeat(40)
  return {
    repair:{status:'local-pass',hashes,main:base},
    checkout:{repository,head,base,number:7,startedAt:iso(at-1000),changed:[...candidateFiles],
      clean:true,files:Object.fromEntries(candidateFiles.map((f,i)=>[f,hashes[i]]))},
    ...verdict(at,true),
    decision:{head,approved:true,by:'reviewer',id:3,repository,number:7,state:'APPROVED',submittedAt:iso(at+1),
      url:'https://github.com/'+repository+'/pull/7#pullrequestreview-3'},
    merged:{repository,number:7,commit,main:commit,at:iso(at+2),parents:[base,head],
      url:'https://github.com/'+repository+'/commit/'+commit,
      comparison:{base_commit:{sha:commit},merge_base_commit:{sha:commit},head:commit,status:'identical'}},
  }
}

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
  ['reused main analysis', e => { e.candidate.analysis.key = e.main.analysis.key }, 'tested'],
  ['failed gate', e => { e.candidate.decision = 'failed' }, 'tested'],
  ['unverified check', e => { e.candidate.decision = 'unverified' }, 'tested'],
  ['approval of another head', e => { e.decision.head = 'c'.repeat(40) }, 'quality-approved'],
  ['changes requested', e => { e.decision.approved = false }, 'quality-approved'],
  ['missing candidate key',e=>{delete e.candidate.analysis.key},'tested'],
  ['missing main key',e=>{delete e.main.analysis.key},'tested'],
  ['wrong main revision',e=>{e.main.analysis.revision=head},'tested'],
  ['wrong candidate revision',e=>{e.candidate.analysis.revision=base},'tested'],
  ['malformed analysis',e=>{e.candidate.analysis=[]},'tested'],
  ['missing nested app',e=>{delete e.candidate.check.app},'tested'],
  ['malformed gate',e=>{e.main.gate.conditions=[null]},'tested'],
  ['wrong PR',e=>{e.candidate.number=72},'tested'],
  ['stale observation',e=>{e.candidate.observedAt=iso(0)},'tested'],
  ['future check',e=>{e.main.check.completed_at=iso(Date.now()+30000)},'tested'],
  ['extra change',e=>{e.checkout.changed.push('src/main.tsx')},'tested'],
  ['wrong main project',e=>{e.main.project='other'},'tested'],
  ['empty digest',e=>{e.repair.hashes=[]},'proposed'],
  ['anonymous reviewer',e=>{delete e.decision.by},'quality-approved'],
  ['no decision',e=>{delete e.decision},'quality-approved'],
  ['unrelated approval',e=>{e.decision.number=6},'quality-approved'],
  ['boolean merge',e=>{e.merged={contains:true}},'human-approved'],
  ['missing merge SHA',e=>{delete e.merged.commit},'human-approved'],
  ['merge outside main',e=>{e.merged.comparison.merge_base_commit.sha=base},'human-approved'],
  ['not merged', e => { e.merged = null }, 'human-approved'],
]) test('holds on ' + name, () => {
  const evidence = good()
  change(evidence)
  const result = review(evidence)
  assert.equal(result.stage, stage)
  assert.equal(result.holds.length, 1)
  assert.equal(result.activated, false)
})
