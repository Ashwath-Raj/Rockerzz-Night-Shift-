import { lstatSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { omegaWorkerMode } from '../worker-campaign.mjs'
import { directory, reader } from '../files.mjs'

const workerEvent=new Set(['worker.assigned','worker.registered','worker.heartbeat','worker.verified',
  'worker.lost','partition.committed'])

function describe(path,id,now) {
  const state=reader(path)
  const start=state.read('start.json')
  if (start.id!==id || !/^[a-f0-9]{40}$/.test(start.source) || ![2,3,4].includes(start.lanes))
    throw new Error('Invalid worker run identity')
  const closed=state.has('result.json')
  const cancelled=state.has('stop.json')
  const omega=start.mode===omegaWorkerMode
  const trace=omega?(state.has('campaign-0')?state.child('campaign-0'):null):state
  const entries=trace?.has('events.jsonl')?trace.events():[]
  const prefix=omega?'campaign-0/':''
  const timeline=entries.flatMap((row,index)=>{
    const {event,at,part,workerPid,attempt,checked}=row
    if (!workerEvent.has(event) || !Number.isFinite(Date.parse(at)) || !Number.isSafeInteger(part) ||
        part<0 || part>=start.lanes) return []
    return [{event,at,part,workerPid:Number.isSafeInteger(workerPid)?workerPid:null,
      attempt:Number.isSafeInteger(attempt)?attempt:null,checked:Number.isSafeInteger(checked)?checked:null,
      citation:prefix+'events.jsonl#L'+(index+1)}]
  })
  const partitions=Array.from({length:start.lanes},(_,part)=>{
    const records=timeline.filter(row=>row.part===part)
    const last=records.at(-1)
    const assignment=records.findLast(row=>row.event==='worker.assigned')
    let phase='waiting'
    if (last?.event==='partition.committed') phase='committed'
    else if (last?.event==='worker.verified') phase='verified receipt'
    else if (cancelled) phase='stop requested'
    else if (last?.event==='worker.lost') phase='lost'
    else if (last) phase=now-Date.parse(last.at)<30000?'lease observed':'lease stale'
    return {part,phase,pid:assignment?.workerPid,attempt:assignment?.attempt,last:last?.at,
      citation:last?.citation,checked:last?.checked}
  })
  const agents=entries.flatMap((row,index)=>{
    if (row.event!=='agent.request' || row.provider!=='local-policy' || row.model!=='local-rules-v1' ||
        !['cartographer','investigator'].includes(row.role) || !Number.isFinite(Date.parse(row.at))) return []
    return [{role:row.role,at:row.at,citation:prefix+'events.jsonl#L'+(index+1)}]
  }).slice(-10)
  const checkpoint=trace?.has('checkpoint.json')?trace.read('checkpoint.json'):null
  const stepNames=['input','choose','audit','review','final']
  const completed=stepNames.filter(step=>checkpoint?.completedNodeIds?.includes(step))
  const next=stepNames.filter(step=>checkpoint?.nextNodeIds?.includes(step))
  return {id,revision:start.source,mode:omega?'Omega local policy':'Direct partition rehearsal',closed,cancelled,
    partitions,timeline:timeline.slice(-80),agents,completed,next}
}

export function workers(root,now=Date.now()) {
  const parent=join(root,'.proofshift','partition-workers')
  if (!lstatSync(parent,{throwIfNoEntry:false})) return []
  return readdirSync(directory(parent),{withFileTypes:true})
    .filter(e=>e.isDirectory() && /^smoke-[a-zA-Z0-9]{6}$/.test(e.name))
    .map(({name})=>({name,time:lstatSync(join(parent,name)).mtimeMs}))
    .sort((a,b)=>b.time-a.time).slice(0,30)
    .map(({name})=>{
      try { return describe(join(parent,name),name,now) }
      catch { return {id:name,error:'Worker evidence unavailable.'} }
    })
}
