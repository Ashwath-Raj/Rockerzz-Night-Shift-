import { sanitized } from '../engine/redact.mjs'
import assert from 'node:assert/strict'
import { gateUrl as analysisGateUrl } from './gate-url.mjs'
import { gateDecision } from './decision.mjs'

export const repository = 'Ashwath-Raj/Rockerzz-Night-Shift-'
const project = 'Ashwath-Raj_Rockerzz-Night-Shift'
const github = 'https://api.github.com/repos/' + repository
const sonar = 'https://sonarcloud.io/api/'
const analysisStatusUrl = 'https://api.sonarcloud.io/analysis/analysis-statuses?projects=' + project
const metrics =
  'ncloc,files,new_lines,bugs,vulnerabilities,code_smells,coverage,security_rating,alert_status'
const headUrl = github + '/git/ref/heads/main'
const historyUrl = sonar + 'project_analyses/search?branch=main&ps=1&project=' + project

// Each token goes only to its own HTTPS host, never in a URL, log or error.
// Other destinations are refused. Rate limits, 5xx and timeouts retry a
// bounded number of times; anything else fails at once.
const tokenFor = {'sonarcloud.io':'SONAR_TOKEN','api.sonarcloud.io':'SONAR_TOKEN','api.github.com':'GITHUB_TOKEN'}
export function makeReader({env = process.env, fetchImpl = fetch, attempts = 3,
  wait = ms => new Promise(r => setTimeout(r, ms))} = {}) {
  return async function read(url) {
    const {protocol, hostname, pathname} = new URL(url)
    if (protocol !== 'https:' || !Object.hasOwn(tokenFor, hostname)) throw new Error('Refused destination ' + hostname)
    const token = env[tokenFor[hostname]]
    const headers = {accept:'application/json', ...(token ? {authorization:'Bearer ' + token} : {})}
    for (let attempt = 1; ; attempt++) {
      let status
      try {
        const response = await fetchImpl(url, {headers, signal:AbortSignal.timeout(12000), redirect:'error'})
        if (response.ok) return await response.json()
        status = response.status
      } catch (error) {
        if (error instanceof SyntaxError) throw new Error(pathname + ' returned malformed JSON')
        status = 'unavailable'
      }
      const retry = status === 'unavailable' || status === 429 || status >= 500
      if (!retry || attempt >= attempts) throw new Error(pathname + ' returned ' + (status === 'unavailable' ? 'no response' : 'HTTP ' + status))
      await wait(1000 * attempt)
    }
  }
}
const readJson = makeReader()

async function snapshot(read) {
  const [head, history] = await Promise.all([read(headUrl), read(historyUrl)])
  const analysis = history.analyses?.[0]
  const sha = head.object?.sha
  if (!/^[a-f0-9]{40}$/.test(sha) || head.ref !== 'refs/heads/main')
    throw new Error('Invalid main ref')
  if (!analysis?.key || analysis.revision !== sha) throw new Error('No current main analysis')
  return { sha, analysis }
}

function sonarCheck(checks, validate = () => {}) {
  const matches = checks.filter(
    (c) => c.app?.slug === 'sonarqubecloud' && c.name === 'SonarCloud Code Analysis',
  )
  if (matches.length !== 1) throw new Error('Expected a single SonarQube check for this commit')
  validate(matches[0])
  const { app, head_sha, status, conclusion, html_url, completed_at } = matches[0]
  return {
    app: { id: app.id, slug: app.slug },
    head_sha,
    status,
    conclusion,
    html_url,
    completed_at,
  }
}

// Only the analysis ID selects the gate. Branch measures are contextual evidence.
export async function verifyMain(expected, read = readJson) {
  const { sha, analysis } = await snapshot(read)
  if (expected !== undefined && expected !== sha)
    throw new Error('Expected revision differs from main')
  const gateUrl = analysisGateUrl(analysis.key)
  const [result, checks, data] = await Promise.all([
    read(gateUrl),
    read(github + '/commits/main/check-runs?app_id=12526&filter=latest'),
    read(sonar + 'measures/component?branch=main&component=' + project + '&metricKeys=' + metrics),
  ])
  const end = await snapshot(read)
  if (sha !== end.sha || analysis.key !== end.analysis.key || analysis.date !== end.analysis.date)
    throw new Error('Analysis changed during verification')
  if (data.component.key !== project) throw new Error('Unexpected SonarQube project')
  const measures = Object.fromEntries(
    data.component.measures.map((m) => [m.metric, m.value ?? m.periods?.[0]?.value]),
  )
  const gate = result.projectStatus
  const check = sonarCheck(checks.check_runs)
  assert.ok(Date.parse(analysis.date) <= Date.parse(check.completed_at) &&
    Date.parse(check.completed_at) <= Date.now()+999, 'Stale main check')
  assert.ok(check.html_url.startsWith('https://github.com/'+repository+'/runs/'), 'Unrelated main check')
  const decision = gateDecision(sha, analysis, gate, check)
  if (measures.alert_status !== gate?.status) throw new Error('Main and analysis gate disagree')
  return {
    observedAt: new Date().toISOString(),
    repository,
    branch: 'main',
    sha,
    project,
    analysis: { key: analysis.key, revision: analysis.revision, date: analysis.date },
    gateUrl,
    gate,
    check,
    measures,
    decision,
  }
}

if (import.meta.main) {
  try {
    if (process.argv.length > 3) throw new Error('Expected at most one commit SHA')
    const receipt = await verifyMain(process.argv[2])
    console.log(JSON.stringify(sanitized(receipt), null, 2))
    if (receipt.decision !== 'passed') process.exitCode = 1
  } catch {
    console.error(
      'SonarQube unverified. Check the expected SHA, latest main analysis and GitHub check.',
    )
    process.exitCode = 2
  }
}

function one(items, matches) {
  const selected = items.filter(matches)
  assert.equal(selected.length, 1, 'Missing or ambiguous PR evidence')
  return selected[0]
}

function matchRefs(pr, target, repoField, repoValue) {
  assert.equal(pr.number, target.number)
  assert.equal(pr.base.ref, 'main')
  assert.equal(pr.base.sha, target.base)
  assert.equal(pr.head.sha, target.head)
  for (const ref of [pr.base, pr.head]) assert.equal(ref.repo[repoField], repoValue)
}

// Only v2 branchIds selects the PR component here. V1 analysis history is
// branch-only and may silently answer for main if given a PR parameter.
async function candidateSnapshot(target, read) {
  const { number, head, base } = target
  const [pr, main, listing, checks] = await Promise.all([
    read(github + '/pulls/' + number), read(headUrl),
    read(sonar + 'project_pull_requests/list?project=' + project),
    read(github + '/commits/' + head + '/check-runs?app_id=12526&filter=latest'),
  ])
  assert.equal(pr.state, 'open')
  matchRefs(pr, target, 'full_name', repository)
  assert.equal(main.ref, 'refs/heads/main')
  assert.equal(main.object.sha, base)
  const row = one(listing.pullRequests, r => r.key === String(number))
  assert.equal(row.url, 'https://github.com/' + repository + '/pull/' + number)
  assert.equal(row.commit.sha, head)
  assert.equal(row.branch, pr.head.ref)
  assert.ok(row.branch && row.base === 'main' && row.target === 'main')
  assert.match(row.pullRequestUuidV1, /^[A-Za-z0-9_-]{1,80}$/)
  const query = analysisStatusUrl + '&branchIds=' + row.pullRequestUuidV1
  const result = await read(query)
  // The catalog spells the array with a hyphen. The live EU API uses camel case.
  const keys = ['analysisStatuses', 'analysis-statuses'].filter(k => Object.hasOwn(result, k))
  assert.equal(keys.length, 1, 'Missing or ambiguous PR status collection')
  const statuses = result[keys[0]]
  assert.ok(Array.isArray(statuses) && statuses.length === 1, 'Expected one PR analysis')
  const current = statuses[0]
  assert.equal(current.project, project)
  assert.equal(current.pullRequest, row.key)
  assert.equal(current.status, 'completed')
  if (current.branch !== undefined) assert.equal(current.branch, row.branch)
  if (current.revision !== undefined) assert.equal(current.revision, head)
  if (row.analysisId !== undefined) assert.equal(row.analysisId, current.analysisId)
  const analyzed = Date.parse(row.analysisDate)
  const updated = Date.parse(current.updatedAt)
  // GitHub timestamps are whole seconds. Require the same check interval,
  // allowing for truncation of fractional seconds at each boundary.
  assert.ok(analyzed <= updated && updated <= Date.now() + 999, 'Invalid PR analysis time')
  assert.equal(checks.total_count, 1)
  assert.equal(checks.check_runs.length, 1)
  const check = sonarCheck(checks.check_runs, c => {
    assert.ok(Number.isSafeInteger(c.id) && c.id > 0)
    assert.equal(c.html_url, 'https://github.com/' + repository + '/runs/' + c.id)
    assert.equal(c.details_url, 'https://sonarcloud.io/dashboard?id=' + project + '&pullRequest=' + number)
    assert.equal(c.app.id, 12526)
    assert.equal(c.head_sha, head)
    assert.equal(c.status, 'completed')
    const linked = one(c.pull_requests, p => p.number === number)
    matchRefs(linked, target, 'url', github)
    assert.equal(linked.head.ref, pr.head.ref)
    const started = Date.parse(c.started_at)
    const finished = Date.parse(c.completed_at)
    assert.ok(started <= finished && started <= analyzed + 999 && updated <= finished + 999 &&
      finished <= Date.now() + 999, 'Stale GitHub check')
  })
  return { component:row.pullRequestUuidV1, branch:row.branch, status:row.status.qualityGateStatus,
    check:{ ...check, id:checks.check_runs[0].id, started_at:checks.check_runs[0].started_at },
    analysis:{key:current.analysisId, revision:row.commit.sha, date:row.analysisDate, updatedAt:current.updatedAt} }
}

// Read-only diagnostics for an existing PR. This does not attest a local checkout.
export async function inspectPullRequest(target, read = readJson) {
  assert.equal(target.repository, repository)
  assert.ok(Number.isSafeInteger(target.number) && target.number > 0)
  for (const sha of [target.base, target.head]) assert.match(sha, /^[a-f0-9]{40}$/)
  assert.notEqual(target.head, target.base)
  const snapshot = await candidateSnapshot(target, read)
  const { analysis, check, status } = snapshot
  const gateUrl = analysisGateUrl(analysis.key)
  const [{projectStatus:gate}, scoped] = await Promise.all([
    read(gateUrl), read(sonar + 'qualitygates/project_status?projectKey=' + project + '&pullRequest=' + target.number),
  ])
  assert.deepEqual(await candidateSnapshot(target, read), snapshot, 'PR or analysis changed')
  assert.deepEqual(scoped.projectStatus, gate, 'PR and analysis gate disagree')
  assert.equal(gate.status, status)
  assert.ok(Array.isArray(gate.conditions) && gate.conditions.length > 0 &&
    gate.conditions.every(c => typeof c.metricKey === 'string' && c.metricKey.trim()),
    'Missing PR gate conditions')
  assert.equal(check.conclusion, status === 'ERROR' ? 'failure' : 'success')
  const decision = gateDecision(target.head, analysis, gate, check)
  assert.notEqual(decision, 'unverified', 'Unverified PR gate')
  const {number,base,head} = target
  return { observedAt:new Date().toISOString(), repository, number, base, head,
    project, ...snapshot, gateUrl, gate, decision }
}

export async function verifyCandidate(target, read = readJson) {
  assert.equal(target.checkout, target.head, 'Checkout differs from candidate')
  return {...await inspectPullRequest(target,read), checkout:target.checkout}
}
