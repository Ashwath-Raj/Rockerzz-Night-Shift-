import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apiKey, hosted, hostedProvider } from '../../sponsors/hosted.mjs'
import { cloudEnv, agentEnv } from '../../sponsors/tirion.mjs'
import { assertRelease, buildRelease } from '../../engine/release.mjs'
import { fingerprint } from '../../engine/identity.mjs'
import { store } from '../../engine/store.mjs'
import { runTeam } from '../../engine/team.mjs'
import { steps } from '../../engine/repair.mjs'
import { fixtureRelease } from './evidence-fixtures.mjs'

const key = 'synthetic-for-provider-tests'
function answer(value,finishReason='STOP',modelVersion=hosted.name) {
  const parts=[{text:JSON.stringify(value)}]
  return Response.json({modelVersion,candidates:[{finishReason,content:{parts}}]})
}
function temporary(t) {
  const dir = mkdtempSync(join(tmpdir(),'proofshift-hosted-'))
  const saved = process.env.GEMINI_API_KEY
  process.env.GEMINI_API_KEY=key
  t.after(()=>{
    rmSync(dir,{recursive:true,force:true})
    if (saved===undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY=saved
  })
  return dir
}

test('cloud edit has one credential reference in an isolated home and no implicit fallback',t=>{
  const home=temporary(t)
  const env=cloudEnv(home)
  assert.equal(env.GEMINI_API_KEY,key)
  assert.equal(env.TIRION_BUILD_PROVIDER_PROFILE,'google')
  assert.equal(env.TIRION_BUILD_BASE_MODEL,hosted.name)
  for (const field of ['GITHUB_TOKEN','SONAR_TOKEN','TIRION_OFFLINE','OPENAI_API_KEY','OLLAMA_HOST'])
    assert.equal(env[field],undefined)
  const settings=readFileSync(join(home,'config/user-settings.toml'),'utf8')
  assert.ok(settings.includes('GEMINI_API_KEY') && !settings.includes(key))
  assert.equal(agentEnv(home,'local').GEMINI_API_KEY,undefined)
  delete process.env.GEMINI_API_KEY
  assert.throws(apiKey,/requires GEMINI_API_KEY/)
})

test('hosted identity is limited to a repair and rejects model substitutions',async ()=>{
  const {manifest}=fixtureRelease({kind:'repair'})
  Object.assign(manifest,{schema:2,model:hosted})
  const id='repair-Test01'
  function check(m) {
    const release={manifest:m,digest:fingerprint(m)}
    const start={id,revision:m.source.commit,release:release.digest,at:new Date().toISOString()}
    assertRelease(release,release,start,id)
  }
  check(manifest)
  assert.throws(()=>check({...manifest,model:{...hosted,name:'other'}}))
  assert.throws(()=>check({...manifest,model:{...hosted,provider:'other'}}))
  assert.throws(()=>check({...manifest,target:{kind:'main'}}))
  await assert.rejects(buildRelease({kind:'main'},true))
})

test('Omega executes both roles through the hosted adapter with synthetic responses and no local calls',async t=>{
  const state=store(temporary(t))
  const requests=[]
  t.mock.method(globalThis,'fetch',async (url,init)=>{
    const body=JSON.parse(init.body)
    requests.push({url,init,body})
    const reply=body.generationConfig.responseFormat.text.schema.properties.priority ?
      {priority:'lost'} : {identity:'order+entitlement'}
    return answer(reply)
  })
  const sequence=steps(state,false,true).slice(0,3)
  const output=await runTeam(state,'hosted-test',{signals:'{}'},sequence,()=>{},true)
  assert.deepEqual(JSON.parse(output),{identity:'order+entitlement'})
  assert.equal(requests.length,2)
  for (const {url,init,body} of requests) {
    assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent')
    assert.equal(init.headers['x-goog-api-key'],key)
    assert.equal(init.redirect,'error')
    assert.equal(body.generationConfig.responseFormat.text.schema.additionalProperties,false)
    assert.ok(body.contents[0].parts.some(p=>p.text.length>0))
    assert.ok(!init.body.includes(key))
  }
  assert.ok(!JSON.stringify(state.events()).includes(key))
  assert.equal(state.events().filter(e=>e.event==='agent.request' && e.provider==='google').length,2)
})

test('hosted adapter refuses bad status, changed model, incomplete and out-of-scope output',async t=>{
  temporary(t)
  const log=[]
  const {role}=steps(null,false)[0]
  const provider=hostedProvider(role,{},()=>{},(...args)=>log.push(args))
  const cases=[
    Response.json({error:key},{status:429}),
    answer({priority:'lost'},'STOP','different'),
    answer({priority:'lost'},'MAX_TOKENS'),
    answer({priority:'other'}),
  ]
  t.mock.method(globalThis,'fetch',async ()=>cases.shift())
  for(let i=0;i<4;i++) await assert.rejects(provider.generate({messages:[],tools:[]}))
  assert.equal(cases.length,0)
  assert.ok(!JSON.stringify(log).includes(key))
})
