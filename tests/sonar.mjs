import assert from 'node:assert/strict'
import receipt from '../runs/sponsor-spike/sonar-main.json' with { type: 'json' }
import repair from '../runs/sponsor-spike/sonar-pr-passed.json' with { type: 'json' }
import failure from '../runs/sponsor-spike/sonar-pr-failed.json' with { type: 'json' }
import { gateUrl } from '../sponsors/gate-url.mjs'
import { gateDecision } from '../sponsors/decision.mjs'
import { verifyMain } from '../sponsors/sonar.mjs'

const { sha, analysis, gate, check, measures, project } = receipt
const other = 'a'.repeat(40)
assert.equal(failure.gate.status, 'ERROR')
assert.equal(failure.check.head_sha, failure.sha)
assert.equal(failure.check.conclusion, 'failure')
assert.equal(repair.pullRequest, failure.pullRequest)
assert.notEqual(repair.sha, failure.sha)
assert.equal(repair.check.head_sha, repair.sha)
assert.equal(repair.check.conclusion, 'success')
assert.equal(repair.gate.status, 'OK')
assert.ok(Number(repair.measures.new_lines) > 0)
assert.equal(repair.measures.new_violations, '0')
assert.equal(gateUrl(analysis.key), receipt.gateUrl)
for (const invalid of [
  null,
  [analysis.key],
  analysis.key.toUpperCase(),
  'missing',
  analysis.key + '&extra=1',
]) {
  assert.throws(() => gateUrl(invalid), /Invalid analysis ID/)
}
assert.equal(sha, '6e2cc82e1cc9e911ec7bf97e32f7d6e2fcdcf2fa')
assert.equal(gateDecision(sha, analysis, gate, check), 'passed')
assert.equal(gateDecision(sha, analysis, { status: 'ERROR' }, check), 'failed')
assert.equal(gateDecision(), 'unverified')
for (const invalid of [
  { status: 'NONE' },
  { status: 'WARN' },
  { status: 'OK', conditions: [] },
  { status: 'OK', conditions: [null] },
  { status: 'OK', conditions: [{ status: 'OK' }, { status: 'ERROR' }] },
  undefined,
])
  assert.equal(gateDecision(sha, analysis, invalid, check), 'unverified')
for (const invalid of [
  { ...check, app: { id: 1 } },
  { ...check, head_sha: other },
  { ...check, status: 'in_progress' },
  { ...check, conclusion: 'failure' },
  undefined,
])
  assert.equal(gateDecision(sha, analysis, gate, invalid), 'unverified')
assert.equal(gateDecision(other, analysis, gate, check), 'unverified')
assert.equal(gateDecision(sha, { revision: sha }, gate, check), 'unverified')

function replay({ changed = false, stale = false, disagree = false } = {}) {
  let reads = 0
  return async (url) => {
    if (url.endsWith('/git/ref/heads/main')) return { ref: 'refs/heads/main', object: { sha } }
    if (url.includes('/project_analyses/search?')) {
      reads += 1
      const key = changed && reads > 1 ? 'rescan' : analysis.key
      return { analyses: [{ ...analysis, key, revision: stale ? other : sha }] }
    }
    if (url.includes('/measures/component?')) {
      const values = Object.entries(measures).map(([metric, value]) => ({ metric, value }))
      return { component: { key: project, measures: values } }
    }
    if (url.includes('/commits/main/check-runs?'))
      return { check_runs: [{ ...check, name: 'SonarCloud Code Analysis' }] }
    assert.equal(
      url,
      'https://sonarcloud.io/api/qualitygates/project_status?analysisId=' + analysis.key,
    )
    return { projectStatus: disagree ? { status: 'ERROR' } : gate }
  }
}

assert.equal((await verifyMain(sha, replay())).decision, 'passed')
await assert.rejects(verifyMain(other, replay()), /differs from main/)
await assert.rejects(verifyMain(sha, replay({ stale: true })), /No current/)
await assert.rejects(verifyMain(sha, replay({ changed: true })), /changed during verification/)
await assert.rejects(verifyMain(sha, replay({ disagree: true })), /disagree/)
console.log(
  'Verified archived SonarQube decision and rejected missing, stale and conflicting evidence',
)
