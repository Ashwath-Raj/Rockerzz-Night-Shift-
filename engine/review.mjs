import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { digest } from '../sponsors/tirion.mjs'
import { repository, verifyCandidate, verifyMain } from '../sponsors/sonar.mjs'
import { store } from './store.mjs'
import { git } from './release.mjs'

export const candidateFiles = ['apps/payments/key.mjs', 'apps/payments/retry.test.json']
const project = 'Ashwath-Raj_Rockerzz-Night-Shift'

// Stages advance only in order, each on its own evidence. Anything unknown
// holds at the last proven stage. No stage merges or activates anything:
// the human decision and merge happen on GitHub and are only read here.
export function review({repair, checkout, candidate = null, main = null, decision = null, merged = null}) {
  const holds = []
  const stage = (() => {
    if (!repair?.hashes) return holds.push('No verified repair'), 'none'
    if (repair.status !== 'local-pass') return holds.push('Repair did not pass locally'), 'proposed'
    if (!checkout?.clean) return holds.push('Checkout has uncommitted files'), 'proposed'
    const tested = candidateFiles.every((f, i) => checkout.files?.[f] === repair.hashes[i])
    if (!tested) return holds.push('Checkout bytes differ from the verified repair'), 'proposed'
    if (!candidate) return holds.push('No PR verdict'), 'tested'
    // A PR gate only means something against a passing, separately analysed main.
    if (!main?.sha || !main.analysis?.key) return holds.push('No main analysis'), 'tested'
    if (main.decision !== 'passed') return holds.push('Main gate ' + main.decision), 'tested'
    const bound = candidate.head === checkout.head && candidate.checkout === checkout.head &&
      candidate.repository === repository && candidate.project === project &&
      candidate.base === main.sha && candidate.analysis?.key !== main.analysis.key
    if (!bound) return holds.push('PR verdict is for another revision, base, project or analysis'), 'tested'
    if (candidate.decision !== 'passed') return holds.push('PR gate ' + candidate.decision), 'tested'
    if (!decision) return holds.push('Human review pending'), 'quality-approved'
    if (decision.head !== candidate.head || decision.approved !== true)
      return holds.push('Human decision not an approval of this head'), 'quality-approved'
    if (!merged?.contains) return holds.push('Not merged into main'), 'human-approved'
    return 'merged'
  })()
  return {stage, holds, activated:false}
}

export function checkoutEvidence() {
  return {head:git('rev-parse', 'HEAD'),
    clean:git('status', '--porcelain', '--untracked-files=all') === '',
    files:Object.fromEntries(candidateFiles.map(f => [f, digest(f)]))}
}

// node engine/review.mjs REPAIR_ID [PR_NUMBER] — read-only; prints the record.
if (import.meta.main) {
  const [id, number] = process.argv.slice(2)
  assert.match(id ?? '', /^repair-[a-zA-Z0-9]{6}$/, 'Usage: review.mjs REPAIR_ID [PR_NUMBER]')
  const dir = join(process.cwd(), '.proofshift', 'repairs', id)
  assert.ok(existsSync(dir), 'Unknown repair')
  const state = store(dir)
  const repair = {...state.read('result.json'), hashes:state.read('verified.json').hashes}
  const checkout = checkoutEvidence()
  let candidate = null, main = null
  if (number) {
    git('fetch', '--quiet', 'origin')
    const base = git('rev-parse', 'origin/main')
    main = await verifyMain(base).catch(error => ({decision:'unverified', error:error.message}))
    candidate = await verifyCandidate({repository, number:Number(number), base, head:checkout.head, checkout:checkout.head})
      .catch(error => ({decision:'unverified', error:error.message}))
  }
  console.log(JSON.stringify({checkout, main, candidate, ...review({repair, checkout, candidate, main})}, null, 2))
}
