import assert from 'node:assert/strict'
import test from 'node:test'
import { verifyCandidate, repository } from '../../sponsors/sonar.mjs'
import { gates, checkPreflight } from '../../engine/night.mjs'
import main from '../../runs/sponsor-spike/sonar-main.json' with {type:'json'}

const base = main.sha
const head = 'a'.repeat(40)
const other = 'b'.repeat(40)
const target = {repository,number:7,base,head,checkout:head}
const key = '11223344-abcd-1234-1234-abcdef012345'
const github = 'https://api.github.com/repos/' + repository
const project = main.project
const dates = [0,1,2,3].map(i => new Date(1700000000000+i*1000).toISOString())

function responses() {
  const repo = {full_name:repository,url:github}
  const pr = {number:7,state:'open',base:{repo,ref:'main',sha:base},head:{repo,ref:'fix',sha:head}}
  const row = {key:'7',url:'https://github.com/'+repository+'/pull/7',commit:{sha:head},branch:'fix',
    base:'main',target:'main',analysisDate:dates[0],status:{qualityGateStatus:'OK'},pullRequestUuidV1:'component7'}
  const analysis = {project,pullRequest:'7',status:'completed',updatedAt:dates[2],analysisId:key}
  const check = {id:42,html_url:'https://github.com/'+repository+'/runs/42',name:'SonarCloud Code Analysis',app:{id:12526,slug:'sonarqubecloud'},head_sha:head,
    started_at:dates[0],completed_at:dates[3],status:'completed',conclusion:'success',
    details_url:'https://sonarcloud.io/dashboard?id='+project+'&pullRequest=7',pull_requests:[structuredClone(pr)]}
  const gate = {status:'OK',conditions:[{status:'OK',metricKey:'new_reliability_rating'}]}
  return {pr,row,check,gate,scoped:structuredClone(gate),result:{analysisStatuses:[analysis]},analysis}
}

function mock(edit = () => {}) {
  let snapshots = 0
  return async url => {
    if (url.endsWith('/pulls/7')) snapshots++
    const data = responses()
    edit(data,snapshots)
    const {pr,row,check,gate,scoped,result} = data
    if (url === github+'/pulls/7') return pr
    if (url === github+'/git/ref/heads/main') return {ref:'refs/heads/main',object:{sha:base}}
    if (url.endsWith('project_pull_requests/list?project='+project)) return {pullRequests:[row]}
    if (url === github+'/commits/'+head+'/check-runs?app_id=12526&filter=latest') return {total_count:1,check_runs:[check]}
    if (url === 'https://api.sonarcloud.io/analysis/analysis-statuses?projects='+project+'&branchIds=component7') return result
    if (url.endsWith('project_status?analysisId='+key)) return {projectStatus:gate}
    if (url.endsWith('project_status?projectKey='+project+'&pullRequest=7')) return {projectStatus:scoped}
    if (url.includes('project_analyses/search?branch=main')) return {analyses:[main.analysis]}
    if (url.includes('commits/main/check-runs')) return {check_runs:[{...main.check,name:check.name}]}
    if (url.includes('measures/component?branch=main')) return {component:{key:project,measures:[{metric:'alert_status',value:'OK'}]}}
    if (url === main.gateUrl) return {projectStatus:main.gate}
    throw new Error('Unexpected URL '+url)
  }
}

test('main and PR gates require distinct analysis IDs and exact checkout', async () => {
  const manifest = {source:{commit:head,repository},target:{kind:'pr',number:7,base},expectedMain:base}
  const result = await gates(manifest,mock())
  assert.equal(result.candidate.analysis.key,key)
  assert.equal(result.candidate.decision,'passed')
  assert.equal(result.candidate.checkout,head)
  assert.equal(result.candidate.check.head_sha,head)
  assert.equal(result.candidate.check.id,42)
  assert.equal(result.candidate.gateUrl,'https://sonarcloud.io/api/qualitygates/project_status?analysisId='+key)
  const documented = await verifyCandidate(target,mock(d => {d.result={'analysis-statuses':[d.analysis]}}))
  assert.equal(documented.analysis.key,key)
  assert.equal(result.main.analysis.key,main.analysis.key)
  await assert.rejects(gates(manifest,mock(d => {d.result = {}})))
  await assert.rejects(gates({...manifest,expectedMain:undefined},mock()))
  await assert.rejects(gates({...manifest,source:{commit:head,repository:'other'}},mock()))
  await assert.rejects(gates({...manifest,target:{kind:'main'},expectedMain:head},mock()))
  assert.equal((await gates({...manifest,source:{commit:base,repository},target:{kind:'main'}},mock())).candidate,null)
})

test('preflight rejects a changed gate, analysis, check or revision even if main still passes', async () => {
  const verdict = await gates({source:{commit:head,repository},target:{kind:'pr',number:7,base},expectedMain:base},mock())
  const ctx = {release:'test'}
  const verify = saved => checkPreflight({ctx,verdict:saved,checked:3354},ctx,verdict,3354)
  verify({...verdict,candidate:{...verdict.candidate,observedAt:dates[0]}})
  for (const change of [
    v => {v.candidate.check.id++},v => {v.candidate.head=other},v => {v.candidate.checkout=other},
    v => {v.candidate.gate.status='ERROR'},v => {v.candidate.analysis.key=v.main.analysis.key},
    v => {v.main.sha=other},v => {v.candidate=null},v => {v.main.decision='failed'},
  ]) {
    const saved = structuredClone(verdict)
    change(saved)
    assert.throws(() => verify(saved))
  }
})

test('reject stale, missing, unrelated and contradictory candidate evidence', async () => {
  for (const patch of [{repository:'elsewhere'},{number:0},{number:8},{checkout:other},{head:other},{base:other}])
    await assert.rejects(verifyCandidate({...target,...patch},mock()))
  for (const change of [
    d => {d.pr.state='closed'},d => {d.pr.head.repo.full_name='fork'},d => {d.pr.base.sha=other},
    d => {d.row.commit.sha=other},d => {d.row.url='other'},d => {d.row.key='8'},d => {d.row.target='other'},
    d => {delete d.analysis.analysisId},d => {d.analysis.analysisId='bad'},d => {delete d.row.pullRequestUuidV1},
    d => {d.analysis.project='other'},d => {d.analysis.pullRequest='8'},d => {d.analysis.revision=other},
    d => {d.analysis.status='pending'},d => {d.result.analysisStatuses=[]},d => {d.analysis.updatedAt='2001-01-01'},
    d => {delete d.analysis.pullRequest},d => {d.analysis.branch='main'},d => {d.row.analysisId=main.analysis.key},
    d => {d.result.analysisStatuses.push(d.analysis)},d => {d.result['analysis-statuses']=[]},
    d => {d.analysis.updatedAt=new Date(Date.parse(dates[3])+1000).toISOString()},
    d => {d.check.started_at=dates[3]},d => {d.check.id=0}, d => {d.check.html_url='unrelated'},
    d => {d.check.head_sha=other},d => {d.check.app.id=1},d => {d.check.conclusion='failure'},
    d => {d.check.details_url='other'},d => {d.check.pull_requests[0].base.sha=other},
    d => {d.check.pull_requests=[]},d => {d.check.completed_at='2001-01-01'},
    d => {d.scoped.status='ERROR'},d => {d.row.status.qualityGateStatus='ERROR'},
    d => {d.gate.conditions=[];d.scoped.conditions=[]},
    d => {delete d.gate.conditions[0].metricKey;delete d.scoped.conditions[0].metricKey},
    (d,n) => {if(n>1) d.analysis.analysisId=main.analysis.key},
    (d,n) => {if(n>1) d.pr.head.sha=other},
  ]) await assert.rejects(verifyCandidate(target,mock(change)))
})

test('a coherent failed PR gate stays failed', async () => {
  const result = await verifyCandidate(target,mock(d => {
    d.row.status.qualityGateStatus=d.gate.status=d.scoped.status='ERROR'
    d.gate.conditions[0].status=d.scoped.conditions[0].status='ERROR'
    d.check.conclusion='failure'
  }))
  assert.equal(result.decision,'failed')
})
