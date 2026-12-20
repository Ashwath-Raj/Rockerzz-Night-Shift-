import { gateUrl as analysisGateUrl } from './gate-url.mjs'
import { gateDecision } from './decision.mjs'

const repository = 'Ashwath-Raj/Rockerzz-Night-Shift-'
const project = 'Ashwath-Raj_Rockerzz-Night-Shift'
const github = 'https://api.github.com/repos/' + repository
const sonar = 'https://sonarcloud.io/api/'
const metrics =
  'ncloc,files,new_lines,bugs,vulnerabilities,code_smells,coverage,security_rating,alert_status'
const headUrl = github + '/git/ref/heads/main'
const historyUrl = sonar + 'project_analyses/search?branch=main&ps=1&project=' + project

async function readJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000), redirect: 'error' })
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

function sonarCheck(checks) {
  const matches = checks.filter(
    (c) => c.app?.slug === 'sonarqubecloud' && c.name === 'SonarCloud Code Analysis',
  )
  if (matches.length !== 1) throw new Error('Expected a single SonarQube check for this commit')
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
