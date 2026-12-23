import assert from 'node:assert/strict'
import { omegaWorkerMode, runWorkerCampaign } from '../engine/worker-campaign.mjs'
import { dependencyDigest, git } from '../engine/release.mjs'
import { fingerprint } from '../engine/identity.mjs'
import { withRun } from '../engine/runs.mjs'

async function run([mode,value,extra]) {
  const resume=mode==='resume'
  assert.equal(extra,undefined)
  const width=Number(value)
  assert.ok(resume || (['run','campaign'].includes(mode) && [2,3,4].includes(width)),'Use run 2|3|4, campaign 2|3|4 or resume RUN_ID')
  assert.equal(git('status','--porcelain','--untracked-files=all'),'','Use a clean checkout')
  const source=git('rev-parse','HEAD')
  const lock=dependencyDigest('node_modules')
  return withRun('.proofshift/partition-workers',{mode:resume?'resume':'smoke',id:value},async(state,id)=>{
    assert.ok(!state.has('stop.json'),'Operator stop requested')
    const prior=resume?state.read('start.json'):null
    const lanes=prior?.lanes??width
    assert.ok([2,3,4].includes(lanes),'Invalid roster')
    const campaign=prior?.mode??(mode==='campaign'?omegaWorkerMode:undefined)
    assert.ok(campaign===undefined || campaign===omegaWorkerMode,'Unsupported worker mode')
    const modeFields=campaign?{mode:campaign}:{}
    const release=fingerprint({source,lock,lanes,node:process.version,...modeFields})
    const start={id,source,release,lanes,...modeFields}
    if (resume) assert.deepEqual(start,prior,'Worker checkout or roster changed')
    else state.save('start.json',start)
    console.log('Partition rehearsal',id)
    const context={id,release,width:lanes}
    const poll=()=>assert.ok(!state.has('stop.json'),'Operator stop requested')
    const result=await runWorkerCampaign(state,context,{poll,mode:campaign})
    poll()
    state.save('result.json',{...start,...result})
    return {id,...result}
  })
}

try { console.log(JSON.stringify(await run(process.argv.slice(2)))) }
catch {
  console.error('Partition rehearsal held. Check the saved archive, clean checkout, Node setup and retry budget.')
  process.exitCode=1
}
