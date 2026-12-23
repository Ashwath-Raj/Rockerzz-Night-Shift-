import assert from 'node:assert/strict'
import { campaign, cycle, initial, parallelAudit, reconcile } from './frontier.mjs'
import { runPartitionPool } from './partition-pool.mjs'
import { runTeam, validateCheckpoint } from './team.mjs'

export const omegaWorkerMode='omega-rules-v1'
const family='boundary'

export async function runWorkerCampaign(state,context,{poll=()=>{},mode}={}) {
  const pool=(...args)=>runPartitionPool(...args,{poll,concurrency:context.width})
  if (mode!==omegaWorkerMode) return parallelAudit(state,context,initial(family),family,pool)
  const ctx={...context,initial:family}
  const progress=reconcile(state,ctx)
  assert.ok(progress.rounds<=1,'Unexpected worker campaign count')
  if (progress.rounds===1) return campaignSummary(progress)
  const policy=({id,options})=>id==='cartographer' && options.includes(family)?family:options[0]
  const team=(archive,name,input,steps)=>runTeam(archive,name,input,steps,poll,false,policy)
  return campaignSummary(await cycle(state,ctx,progress,poll,team,pool))
}

function campaignSummary(progress) {
  const {family,first,count,histories}=progress.last
  return {family,first,count,histories}
}

export function verifyWorkerCampaign(state,context) {
  const ctx={...context,initial:family}
  const progress=reconcile(state,ctx,(archive,checkpoint,beginning)=>{
    const sequence=campaign(archive,ctx,beginning)
    validateCheckpoint(checkpoint,checkpoint.state.input,sequence)
    assert.ok(archive.events().some(event=>event.event==='agent.request' && event.provider==='local-policy'),
      'No recorded local Omega decision')
  })
  assert.equal(progress.rounds,1,'Expected exactly one completed Omega campaign')
  return campaignSummary(progress)
}
