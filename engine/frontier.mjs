import assert from 'node:assert/strict'
import { families, partitions, runBatch, sealReceipt, validateReceipt } from './campaign.mjs'
import { refundKey } from '../apps/payments/key.mjs'
import { decision, role, runTeam } from './team.mjs'

export function initial(next) {
  assert.ok(families.includes(next))
  return {cursor:Object.fromEntries(families.map(k => [k,0])), next, rounds:0, checked:0}
}

function options(progress, width) {
  const low = Math.min(...Object.values(progress.cursor))
  return families.filter(k => progress.cursor[k] < partitions && progress.cursor[k] <= low + width)
}

function inputFor(ctx, progress) {
  return {run:ctx.id, release:ctx.release, round:progress.rounds,
    frontier:JSON.stringify(progress.cursor), next:progress.next}
}

function checkEvent(events, name, fields) {
  const matches = events.filter(e => e.event === name && e.id === fields.id)
  assert.ok(matches.length <= 1, 'Duplicate completion event')
  if (!matches.length) return false
  const {at:_at,pid:_pid,event:_event,...value} = matches[0]
  assert.deepEqual(value, fields, 'Contradictory completion event')
  return true
}

// With no executor this is a read-only verification of the exact requested
// range, including the case where Omega returned a cached finished checkpoint.
export function audit(state, ctx, progress, family, execute) {
  assert.ok(Number.isSafeInteger(ctx.width) && ctx.width > 0)
  assert.ok(options(progress,ctx.width).includes(family))
  assert.ok(!state.has('rejected.json'), 'Rejected partition held')
  const first = progress.cursor[family]
  const count = Math.min(ctx.width, partitions-first)
  const identity = {run:ctx.id, release:ctx.release, round:progress.rounds}
  let histories = 0
  const events = state.events().filter(e => e.event === 'partition.committed')
  const permitted = new Set(Array.from({length:count},(_,i) => 'part-'+(first+i)+'.json'))
  for (const name of state.names().filter(n => n.startsWith('part-') && n.endsWith('.json')))
    assert.ok(permitted.has(name), 'Unexpected partition receipt')
  assert.ok(events.length <= count && events.every((e,i) => e.id === first+i),
    'Unexpected partition event')
  for (let part=first; part < first+count; part++) {
    const name = 'part-' + part + '.json'
    if (!state.has(name)) {
      assert.ok(execute && !events.some(e => e.id === part), 'Missing partition receipt')
      const batch = execute(family,part)
      let receipt
      try {
        receipt = sealReceipt(batch,identity,family,part)
      } catch (error) {
        state.save('rejected.json',{family,part,identity,batch})
        throw error
      }
      state.save(name,receipt)
    }
    const receipt = state.read(name)
    const {checked} = validateReceipt(receipt,identity,family,part)
    const fields = {id:part,family,part,checked,digest:receipt.digest}
    if (!checkEvent(events,'partition.committed',fields)) {
      assert.ok(execute, 'Missing partition commit event')
      state.log('partition.committed',fields)
    }
    histories += checked
  }
  return {family,first,count,histories}
}

export async function parallelAudit(state,ctx,progress,family,pool) {
  assert.ok(Number.isSafeInteger(ctx.width) && ctx.width>0)
  assert.ok(options(progress,ctx.width).includes(family))
  assert.ok(!state.has('rejected.json'),'Rejected partition held')
  const identity={run:ctx.id,release:ctx.release,round:progress.rounds}
  const from=progress.cursor[family]
  const count=Math.min(ctx.width,partitions-from)
  const missing=Array.from({length:count},(_,i)=>from+i).filter(part=>!state.has('part-'+part+'.json'))
  const verified=await pool(state,identity,family,missing)
  return audit(state,ctx,progress,family,(_family,part)=>verified.get(part))
}

export function campaign(state, ctx, progress, poll, pool) {
  const open = options(progress,ctx.width)
  assert.ok(open.length)
  return [
    {id:'choose',role:role('cartographer','Prioritize one unopened refund campaign from the offered options. Return JSON.', 'family',open),
      prompt:'Counts by profile {{input.frontier}}. Follow-up suggested by investigator: {{input.next}}. shared tests local IDs across orders, split tests four partials, boundary tests delimiter collisions. Choose the highest-risk available family.'},
    {id:'audit',description:'Verify the next disjoint partition of the payment history space.',
      args:{plan:'{{nodes.choose.content}}'},execute:({plan})=>{
        const family = decision(plan,'family',open)
        if (pool) return parallelAudit(state,ctx,progress,family,pool).then(summary=>JSON.stringify(summary))
        return JSON.stringify(audit(state,ctx,progress,family,(name,part) =>
          runBatch(refundKey,name,part,{poll})))
      }},
    {id:'review',role:role('investigator','Review the verified campaign. Recommend the next complementary risk as JSON.', 'family',families),
      prompt:'Completed {{nodes.audit.content}}. Choose a different family for follow-up: ' + families.join(', ') + '. Shared checks per-order IDs, split checks multiple partial refunds, boundary checks ambiguous identifiers.'},
  ]
}

function completed(state, ctx, progress, inspect) {
  const checkpoint = state.read('checkpoint.json')
  assert.equal(checkpoint.phase,'finished')
  assert.deepEqual(checkpoint.nextNodeIds,[])
  assert.deepEqual(checkpoint.completedNodeIds,['input','choose','audit','review','final'])
  assert.deepEqual(checkpoint.state.input,inputFor(ctx,progress))
  const nodes = checkpoint.state.nodes
  assert.equal(nodes.audit.ok,true,'Unsuccessful audit checkpoint')
  assert.equal(nodes.final,nodes.review.content,'Contradictory final checkpoint')
  const family = decision(nodes.choose.content,'family',families)
  const summary = audit(state,ctx,progress,family)
  assert.deepEqual(JSON.parse(nodes.audit.content),summary)
  const next = decision(nodes.review.content,'family',families)
  const {first,count,histories} = summary
  const id = progress.rounds
  inspect?.(state, checkpoint, progress)
  const finishedAt = checkpoint.createdAt
  assert.ok(Number.isFinite(Date.parse(finishedAt)))
  return {rounds:id+1, checked:progress.checked+histories,
    cursor:{...progress.cursor,[family]:first+count}, next, last:{id,...summary,next,finishedAt}}
}

export async function cycle(root, ctx, progress, poll, team = runTeam, pool) {
  const id = progress.rounds
  assert.deepEqual(progress,root.has('progress.json') ? root.read('progress.json') : initial(ctx.initial),
    'Stale frontier')
  const state = root.child('campaign-'+id)
  const input = inputFor(ctx,progress)
  if (state.has('checkpoint.json')) assert.deepEqual(state.read('checkpoint.json').state.input,input)
  await team(state,'refund-campaign-'+id,input,campaign(state,ctx,progress,poll,pool))
  const update = completed(state,ctx,progress)
  root.save('progress.json',update)
  root.log('campaign.completed',update.last)
  return update
}

// Rebuild committed rounds from their evidence. Only the final event may lag
// its frontier. Never add an event total to an already persisted count.
export function reconcile(root, ctx, inspect) {
  let progress = initial(ctx.initial)
  const saved = root.has('progress.json') ? root.read('progress.json') : progress
  const events = root.events().filter(e => e.event === 'campaign.completed')
  assert.ok(Number.isSafeInteger(saved.rounds) && saved.rounds >= 0 && saved.rounds <= families.length*partitions)
  assert.ok(events.length === saved.rounds || events.length === saved.rounds-1, 'Frontier and events disagree')
  for (let id=0; id<saved.rounds; id++) {
    assert.ok(root.has('campaign-'+id), 'Missing campaign')
    progress = completed(root.child('campaign-'+id),ctx,progress,inspect)
    if (id < events.length) assert.ok(checkEvent([events[id]],'campaign.completed',progress.last))
  }
  assert.deepEqual(saved,progress,'Invalid frontier')
  if (events.length < saved.rounds) {
    assert.ok(!inspect, 'Missing campaign completion')
    root.log('campaign.completed',progress.last)
  }
  return progress
}
