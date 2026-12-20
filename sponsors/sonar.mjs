import assert from 'node:assert/strict'
import { gateUrl as analysisGateUrl } from './gate-url.mjs'
import { gateDecision } from './decision.mjs'

export const repository = 'Ashwath-Raj/Rockerzz-Night-Shift-'
const project = 'Ashwath-Raj_Rockerzz-Night-Shift'
const github = 'https://api.github.com/repos/' + repository
const sonar = 'https://sonarcloud.io/api/'
const metrics =
  'ncloc,files,new_lines,bugs,vulnerabilities,code_smells,coverage,security_rating,alert_status'
const headUrl = github + '/git/ref/heads/main'
const historyUrl = sonar + 'project_analyses/search?branch=main&ps=1&project=' + project

async function readJson(url) {
  const headers = {}
  if (url.startsWith(sonar + 'ce/component?') && process.env.SONAR_TOKEN)
    headers.Authorization = 'Bearer ' + process.env.SONAR_TOKEN
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(12000), redirect: 'error' })
  if (!response.ok) throw new Error(new URL(url).pathname + ' returned HTTP ' + response.status)
  return response.json()
}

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
  if (sha !== end.sha || analysis.key !== end.analysis.key)
    throw new Error('Analysis changed during verification')
  if (data.component.key !== project) throw new Error('Unexpected SonarQube project')
  const measures = Object.fromEntries(
    data.component.measures.map((m) => [m.metric, m.value ?? m.periods?.[0]?.value]),
  )
  const gate = result.projectStatus
  const check = sonarCheck(checks.check_runs)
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
    console.log(JSON.stringify(receipt, null, 2))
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

// project_analyses/search has no PR selector. Resolve the latest successful
// Compute Engine task for the PR component itself, never the parent project.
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
  const ce = await read(sonar + 'ce/component?componentId=' + row.pullRequestUuidV1)
  assert.deepEqual(ce.queue, [], 'Analysis pending')
  const task = ce.current
  assert.equal(task.componentKey, project)
  assert.equal(task.componentId, row.pullRequestUuidV1)
  if (task.pullRequest !== undefined) assert.equal(task.pullRequest, row.key)
  if (task.revision !== undefined) assert.equal(task.revision, head)
  assert.equal(task.status, 'SUCCESS')
  assert.ok(task.id && task.analysisId)
  const date = Date.parse(row.analysisDate)
  const submitted = Date.parse(task.submittedAt)
  const finished = Date.parse(task.executedAt ?? task.finishedAt)
  assert.ok(date <= submitted && submitted <= finished, 'Stale analysis task')
  const check = sonarCheck(checks.check_runs, c => {
    assert.equal(c.details_url, 'https://sonarcloud.io/dashboard?id=' + project + '&pullRequest=' + number)
    assert.equal(c.app.id, 12526)
    assert.equal(c.head_sha, head)
    assert.equal(c.status, 'completed')
    const linked = one(c.pull_requests, p => p.number === number)
    matchRefs(linked, target, 'url', github)
    assert.equal(linked.head.ref, pr.head.ref)
    assert.ok(Date.parse(c.started_at) <= finished && Date.parse(c.completed_at) >= submitted, 'Stale check')
  })
  return { component:task.componentId, task:task.id, status:row.status.qualityGateStatus, check,
    analysis:{ key:task.analysisId, revision:row.commit.sha, date:row.analysisDate } }
}

export async function verifyCandidate(target, read = readJson) {
  assert.equal(target.repository, repository)
  assert.ok(Number.isSafeInteger(target.number) && target.number > 0)
  for (const sha of [target.base, target.head]) assert.match(sha, /^[a-f0-9]{40}$/)
  assert.equal(target.checkout, target.head)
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
  assert.equal(check.conclusion, status === 'ERROR' ? 'failure' : 'success')
  const decision = gateDecision(target.head, analysis, gate, check)
  assert.notEqual(decision, 'unverified', 'Unverified PR gate')
  return { observedAt:new Date().toISOString(), ...target, project, ...snapshot, gateUrl, gate, decision }
}
