import assert from 'node:assert/strict'
import { join } from 'node:path'
import { digest } from '../sponsors/tirion.mjs'
import { repository, verifyCandidate, verifyMain } from '../sponsors/sonar.mjs'
import { git } from './release.mjs'
import { requireVerdict, sha, time } from './gates.mjs'
import { reader } from './files.mjs'
import { repairProof } from './repair.mjs'

export const candidateFiles = ['apps/payments/key.mjs', 'apps/payments/retry.test.json']
const held = (stage,reason) => ({stage,holds:[reason],activated:false})

function quality(repair,checkout,main,candidate) {
  assert.match(checkout.base,sha)
  assert.equal(checkout.base, repair.main)
  assert.equal(checkout.repository,repository)
  assert.ok(Array.isArray(checkout.changed) && checkout.changed.length > 0 &&
    checkout.changed.every(file => candidateFiles.includes(file)), 'Change outside reviewed scope')
  const target = {kind:'pr', number:checkout.number, base:checkout.base}
  requireVerdict({source:{repository,commit:checkout.head},target,expectedMain:checkout.base},
    {main,candidate},{from:time(checkout.startedAt),until:Date.now()})
}

// A review must identify an actual review resource on this PR and this head.
function approved(d,c) {
  assert.equal(d.repository,repository)
  assert.equal(d.number,c.number)
  assert.equal(d.head,c.head)
  assert.equal(d.approved,true)
  assert.equal(d.state,'APPROVED')
  assert.ok(Number.isSafeInteger(d.id) && d.id > 0)
  assert.match(d.by,/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}$/)
  assert.equal(d.url,'https://github.com/'+repository+'/pull/'+c.number+'#pullrequestreview-'+d.id)
  assert.ok(time(d.submittedAt) >= time(c.check.completed_at) && time(d.submittedAt) <= Date.now())
}

// Only credit an observed two-parent merge with a linked path to current main.
// Squash/rebase and unobserved merges remain pending.
function contained(merged,decision,candidate) {
  assert.equal(merged.repository,repository)
  assert.equal(merged.number,candidate.number)
  assert.match(merged.commit,sha)
  assert.match(merged.main,sha)
  assert.ok(time(merged.at) >= time(decision.submittedAt) && time(merged.at) <= Date.now())
  assert.deepEqual(merged.parents,[candidate.base,candidate.head])
  assert.ok(!merged.parents.includes(merged.commit))
  assert.equal(merged.url,'https://github.com/'+repository+'/commit/'+merged.commit)
  assert.equal(merged.comparison.base_commit.sha,merged.commit)
  assert.equal(merged.comparison.merge_base_commit.sha,merged.commit)
  assert.equal(merged.comparison.head,merged.main)
  assert.equal(merged.comparison.status,merged.main===merged.commit?'identical':'ahead')
}

export function review({repair,checkout,candidate=null,main=null,decision=null,merged=null} = {}) {
  if (!repair?.hashes) return held('none','No verified repair')
  if (repair.status !== 'local-pass' || checkout?.clean !== true || typeof checkout.head !== 'string' ||
      !sha.test(checkout.head) || !Array.isArray(repair.hashes) || repair.hashes.length !== 2 ||
      !candidateFiles.every((f,i) => typeof repair.hashes[i] === 'string' && /^[a-f0-9]{64}$/.test(repair.hashes[i]) &&
        repair.hashes[i] === checkout.files?.[f]) || repair.hashes[0] === repair.hashes[1])
    return held('proposed','Local verification, clean checkout or exact bytes missing')
  if (!main || !candidate) return held('tested','Main and PR analyses required')
  try { quality(repair,checkout,main,candidate) }
  catch { return held('tested','Incomplete or mismatched PR, scope or quality evidence') }
  try { approved(decision,candidate) }
  catch { return held('quality-approved','Attributable human approval pending') }
  try { contained(merged,decision,candidate) }
  catch { return held('human-approved','Verified merge containment pending') }
  return {stage:'merged',holds:[],activated:false}
}

export function checkoutEvidence() {
  return {startedAt:new Date().toISOString(),repository,head:git('rev-parse','HEAD'),
    clean:git('status','--porcelain','--untracked-files=all') === '',
    files:Object.fromEntries(candidateFiles.map(f => [f,digest(f)]))}
}

async function diagnose(id,number) {
  assert.match(id,/^repair-[a-zA-Z0-9]{6}$/)
  const state=reader(join(process.cwd(),'.proofshift','repairs',id))
  const repair=repairProof(state,id)
  const checkout=checkoutEvidence()
  if (!number) return review({repair,checkout})
  assert.match(number,/^[1-9]\d*$/)
  assert.equal(git('remote','get-url','origin'),'https://github.com/'+repository+'.git')
  const base=git('rev-parse','origin/main')
  git('merge-base','--is-ancestor',base,'HEAD')
  const changed=git('diff','--no-renames','--name-only','-z',base+'...HEAD').split('\0').filter(Boolean)
  const target={repository,number:Number(number),base,head:checkout.head,checkout:checkout.head}
  const main=await verifyMain(base)
  const candidate=await verifyCandidate(target)
  const end=checkoutEvidence()
  assert.deepEqual({...end,startedAt:checkout.startedAt},checkout)
  return review({repair,checkout:{...checkout,base,changed,number:target.number},candidate,main})
}

if (import.meta.main) {
  const result=await diagnose(...process.argv.slice(2)).catch(()=>held('none','Unavailable or invalid evidence. Check ID, release, refs and live service records.'))
  console.log(JSON.stringify({...result,diagnostic:true},null,2))
  if (result.holds.length) process.exitCode=2
}
