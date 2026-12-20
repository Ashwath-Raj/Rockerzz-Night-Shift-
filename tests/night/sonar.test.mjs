import assert from 'node:assert/strict'
import test from 'node:test'
import { verifyCandidate, repository } from '../../sponsors/sonar.mjs'
import { gates } from '../../engine/night.mjs'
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
  const task = {id:'task7',componentKey:project,componentId:'component7',status:'SUCCESS',
    submittedAt:dates[1],executedAt:dates[2],analysisId:key}
  const check = {name:'SonarCloud Code Analysis',app:{id:12526,slug:'sonarqubecloud'},head_sha:head,
    started_at:dates[0],completed_at:dates[3],status:'completed',conclusion:'success',
    details_url:'https://sonarcloud.io/dashboard?id='+project+'&pullRequest=7',pull_requests:[structuredClone(pr)]}
  const gate = {status:'OK',conditions:[{status:'OK',metricKey:'new_reliability_rating'}]}
  return {pr,row,task,check,gate,scoped:structuredClone(gate),queue:[]}
}

function mock(edit = () => {}) {
  let snapshots = 0
  return async url => {
    if (url.endsWith('/pulls/7')) snapshots++
    const data = responses()
    edit(data,snapshots)
    const {pr,row,task,check,gate,scoped,queue} = data
    if (url === github+'/pulls/7') return pr
    if (url === github+'/git/ref/heads/main') return {ref:'refs/heads/main',object:{sha:base}}
    if (url.endsWith('project_pull_requests/list?project='+project)) return {pullRequests:[row]}
    if (url === github+'/commits/'+head+'/check-runs?app_id=12526&filter=latest') return {check_runs:[check]}
    if (url.endsWith('ce/component?componentId=component7')) return {current:task,queue}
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
  assert.equal(result.main.analysis.key,main.analysis.key)
  await assert.rejects(gates(manifest,mock(d => {d.task = null})))
  await assert.rejects(gates({...manifest,target:{kind:'main'},expectedMain:head},mock()))
  assert.equal((await gates({...manifest,source:{commit:base},target:{kind:'main'}},mock())).candidate,null)
})

test('reject stale, missing, unrelated and contradictory candidate evidence', async () => {
  for (const patch of [{repository:'elsewhere'},{number:0},{number:8},{checkout:other},{head:other},{base:other}])
    await assert.rejects(verifyCandidate({...target,...patch},mock()))
  for (const change of [
    d => {d.pr.state='closed'},d => {d.pr.head.repo.full_name='fork'},d => {d.pr.base.sha=other},
    d => {d.row.commit.sha=other},d => {d.row.url='other'},d => {d.row.key='8'},d => {d.row.target='other'},
    d => {delete d.task.analysisId},d => {d.task.analysisId='bad'},d => {d.task.componentId='main'},
    d => {d.task.componentKey='other'},d => {d.task.pullRequest='8'},d => {d.task.revision=other},
    d => {d.task.status='FAILED'},d => {d.queue=[{}]},d => {d.task.submittedAt='2001-01-01'},
    d => {d.check.head_sha=other},d => {d.check.app.id=1},d => {d.check.conclusion='failure'},
    d => {d.check.details_url='other'},d => {d.check.pull_requests[0].base.sha=other},
    d => {d.check.pull_requests=[]},d => {d.check.completed_at='2001-01-01'},
    d => {d.scoped.status='ERROR'},d => {d.row.status.qualityGateStatus='ERROR'},
    d => {d.gate.conditions=[];d.scoped.conditions=[]},
    (d,n) => {if(n>1) d.task.analysisId=main.analysis.key},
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
