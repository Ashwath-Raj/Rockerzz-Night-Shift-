import assert from 'node:assert/strict'
import { repository } from '../sponsors/sonar.mjs'
import { gateDecision } from '../sponsors/decision.mjs'
import { gateUrl } from '../sponsors/gate-url.mjs'

export const project = 'Ashwath-Raj_Rockerzz-Night-Shift'
export const sha = /^[0-9a-f]{40}$/
export function time(value) {
  assert.equal(typeof value, 'string')
  assert.match(value, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:?\d\d)$/)
  const ms = Date.parse(value)
  assert.ok(Number.isFinite(ms), 'Invalid evidence time')
  return ms
}

// Validate a stored receipt too. Comparing two identical partial records is insufficient.
export function requireGate(row, revision, {from = 0, until = Date.now(), pr} = {}) {
  assert.match(revision, sha)
  assert.equal(row.repository, repository)
  assert.equal(row.project, project)
  const {analysis, gate, check} = row
  assert.equal(row.decision, 'passed')
  assert.equal(gateDecision(revision,analysis,gate,check), 'passed')
  assert.equal(row.gateUrl, gateUrl(analysis.key))
  assert.ok(gate.conditions.every(c => typeof c.metricKey === 'string' && c.metricKey.trim()))
  assert.equal(check.app.slug, 'sonarqubecloud')
  const link = 'https://github.com/' + repository + '/runs/'
  assert.ok(check.html_url.startsWith(link) && /^[1-9]\d*$/.test(check.html_url.slice(link.length)))
  const observed = time(row.observedAt)
  const analyzed = time(analysis.date)
  const finished = time(check.completed_at)
  assert.ok(from <= observed && observed <= until && analyzed <= finished + 999 &&
    finished <= observed + 999, 'Stale or inconsistent analysis time')
  if (!pr) {
    assert.equal(row.sha, revision)
    assert.equal(row.branch, 'main')
    assert.equal(row.measures.alert_status, gate.status)
    assert.ok(typeof row.measures.vulnerabilities==='string' && /^\d+$/.test(row.measures.vulnerabilities))
    return
  }
  assert.ok(Number.isSafeInteger(pr.number) && pr.number > 0)
  assert.equal(row.number, pr.number)
  assert.match(pr.base, sha)
  assert.notEqual(pr.base, revision)
  assert.equal(row.base, pr.base)
  assert.equal(row.head, revision)
  assert.equal(row.checkout, revision)
  assert.ok(typeof row.branch === 'string' && row.branch.trim())
  assert.match(row.component, /^[a-zA-Z0-9_-]{1,80}$/)
  assert.ok(typeof row.component === 'string')
  assert.equal(row.status, gate.status)
  assert.ok(Number.isSafeInteger(check.id) && check.id > 0)
  assert.equal(check.html_url, link + check.id)
  const updated = time(analysis.updatedAt)
  assert.ok(time(check.started_at) <= analyzed + 999 && analyzed <= updated && updated <= finished + 999)
}

export function requireVerdict(manifest, verdict, bounds) {
  const {expectedMain, target, source} = manifest
  assert.equal(source.repository, repository)
  requireGate(verdict.main, expectedMain, bounds)
  if (target.kind === 'pr') {
    assert.equal(target.base, expectedMain)
    requireGate(verdict.candidate, source.commit, {...bounds, pr:target})
    assert.notEqual(verdict.candidate.analysis.key, verdict.main.analysis.key)
  } else {
    assert.equal(verdict.candidate, null)
    if (target.kind === 'main') assert.equal(expectedMain, source.commit)
  }
}
