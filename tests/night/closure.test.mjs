import test from 'node:test'
import assert from 'node:assert/strict'
import { closeRun, sampleEveryMs } from '../../engine/night.mjs'
import { initial, cycle, audit } from '../../engine/frontier.mjs'
import { expectedBatch } from '../../engine/campaign.mjs'
import { fingerprint } from '../../engine/identity.mjs'
import { model } from '../../engine/team.mjs'
import { fixtureRelease, iso, verdict, base } from './evidence-fixtures.mjs'

const id = 'qualification-Close1'
const minutes = 362
// Preserve actual receipt, checkpoint and closure code. Only transport, work
// and clock are simulated. No operational directory or release is created.
function memory(clock,dir=id) {
  const files = new Map(), events = [], children = new Map()
  return {dir, events:()=>events,names:()=>[...files.keys()],has:k=>files.has(k)||children.has(k),
    read:k=>files.get(k),save:(k,v)=>files.set(k,structuredClone(v)),
    write:(k,v)=>files.set(k, k.endsWith('.json')?JSON.parse(v):v),
    log:(event,detail)=>events.push({event,at:iso(clock.at),...detail}),
    child:k=>{
      if (!children.has(k)) children.set(k,memory(clock,k))
      return children.get(k)
    }}
}

function checkpoint(input,summary,i,at) {
  const agent=(agentId,family)=>({agentId,id:'run_'+agentId+i,content:JSON.stringify({family})})
  const nodes={input,choose:agent('cartographer',summary.family),
    audit:{name:'audit',id:'tool_call_'+i,ok:true,metadata:{annotations:{readOnly:true}},content:JSON.stringify(summary)},
    review:agent('investigator','split')}
  nodes.final=nodes.review.content
  const done=Object.keys(nodes)
  const steps=done.map((nodeId,j)=>({nodeId,superstep:j,status:'succeeded',output:nodes[nodeId],
    kind:['input','agent','tool','agent','output'][j],...(nodes[nodeId].id ? {runtimeRunId:nodes[nodeId].id} : {}),
    input:[input,'choose',nodes.choose,'review',nodes.review][j]}))
  return {phase:'finished',id:'workflow_checkpoint_'+i,createdAt:iso(at),nextNodeIds:[],
    completedNodeIds:done,scheduledNodeIds:done,state:{input,nodes,steps}}
}

async function evidence(change={}) {
  const wall=Date.now()-minutes*sampleEveryMs-60000, mono=1000
  const clock={at:wall-20000}, root=memory(clock)
  const release=fixtureRelease(change.pr?{kind:'pr',number:7,base}:undefined)
  const revision=release.manifest.source.commit
  const ctx={id,release:release.digest,initial:'boundary',width:6}
  root.save('release.json',release)
  root.save('start.json',{id,release:ctx.release,revision,at:iso(clock.at)})
  const opening=verdict(wall-10000,change.pr)
  root.save('preflight.json',{ctx,verdict:opening,checked:3354})
  clock.at=wall-1000
  root.log('preflight.passed',{resumed:false,scope:release.manifest.target.kind,initial:ctx.initial,
    main:base,candidate:opening.candidate?.head??null,checked:3354})
  let progress=initial(ctx.initial)
  for(let k=0;k<=minutes;k++) {
    clock.at=wall+k*sampleEveryMs
    if (!change.skip?.includes(k)) root.log(k?'interval.sampled':'interval.started',
      {wall:clock.at,mono:mono+k*sampleEveryMs,bytes:2**40,ac:true,release:ctx.release,...change.sample?.(k)})
    if(k%4!==1) continue
    if(change.cluster) clock.at=wall+361*sampleEveryMs
    progress=await cycle(root,ctx,progress,()=>{},async(state,name,input,sequence)=>{
      const i=progress.rounds
      const family=['boundary','shared','split'][i%3]
      state.log('agent.request',{role:'cartographer',model})
      const summary=audit(state,ctx,progress,family,expectedBatch)
      state.log('agent.request',{role:'investigator',model})
      const saved=checkpoint(input,summary,i,clock.at)
      state.save('checkpoint.json',saved)
      state.log('omega.checkpoint',{phase:'finished',checkpoint:saved.id,digest:fingerprint(saved),done:saved.completedNodeIds,next:[]})
    })
  }
  root.save('final-gates.json',{...opening,main:{...opening.main,observedAt:iso(clock.at-1000)},
    candidate:opening.candidate && {...opening.candidate,observedAt:iso(clock.at-1000)}})
  const result={id,release:ctx.release,status:'window-complete',qualified:true,resumed:false,revision,
    at:iso(clock.at),elapsedMs:minutes*sampleEveryMs,rounds:progress.rounds,checked:progress.checked}
  return {root,progress,result}
}

test('a complete durable record qualifies and agrees with its own samples', async () => {
  const {root,progress,result} = await evidence()
  assert.equal(closeRun(root,progress,result).qualified,true)
  assert.ok(root.has('result.json'))
})

test('distributed candidate qualification binds both distinct live-style receipts',async()=>{
  const {root,progress,result}=await evidence({pr:true})
  assert.equal(closeRun(root,progress,result).qualified,true)
})

const cases = {
  'all work at the end':()=>evidence({cluster:true}),
  'invalid opening power':()=>evidence({sample:k=>k?{}:{ac:false}}),
  'low opening disk':()=>evidence({sample:k=>k?{}:{bytes:6*2**30}}),
  'missing opening telemetry':()=>evidence({skip:[0]}),
  'missing agent activity':async()=>{const e=await evidence();e.root.child('campaign-0').events().shift();return e},
  'unrelated checkpoint':async()=>{const e=await evidence();e.root.child('campaign-0').read('checkpoint.json').state.input.run='other';return e},
  'reused checkpoint':async()=>{const e=await evidence();e.root.child('campaign-1').read('checkpoint.json').id='workflow_checkpoint_0';return e},
  'wrong checkpoint digest':async()=>{const e=await evidence();e.root.child('campaign-0').events().at(-1).digest='a'.repeat(64);return e},
  'duplicate requests':async()=>{const e=await evidence();const rows=e.root.child('campaign-0').events();rows.unshift({...rows[0]});return e},
  'missing steps':async()=>{const e=await evidence();e.root.child('campaign-0').read('checkpoint.json').state.steps=[];return e},
  'missing partition event':async()=>{const e=await evidence();e.root.child('campaign-0').events().splice(1,1);return e},
  'changed run ID':async()=>{const e=await evidence();e.result.id='qualification-Abcd12';return e},
  'changed source':async()=>{const e=await evidence();e.result.revision='b'.repeat(40);return e},
  'missing final activity':async()=>{const e=await evidence();e.root.events().splice(-2,1);return e},
  ...Object.fromEntries(Object.entries({
    'matching incomplete gates':v=>{v.main={sha:base,observedAt:v.main.observedAt}},
    'wrong project':v=>{v.main.project='other'},
    'wrong main revision':v=>{v.main.analysis.revision='b'.repeat(40)},
    'wrong candidate revision':v=>{v.candidate.analysis.revision=base},
    'stale closing receipt':v=>{v.main.observedAt=iso(0)},
    'missing PR check':v=>{delete v.candidate.check},
  }).map(([name,mutate])=>[name,async()=>{
    const e=await evidence({pr:true})
    mutate(e.root.read('preflight.json').verdict)
    mutate(e.root.read('final-gates.json'))
    return e
  }])),
  'fabricated elapsed time':async () => { const e = await evidence(); e.result.elapsedMs += 1; return e },
  'missing final gate':async () => { const e = await evidence(); e.root.write('final-gates.json','null'); return e },
  'changed final gate':async () => { const e = await evidence(); e.root.save('final-gates.json',{main:{observedAt:new Date().toISOString(),sha:'b'.repeat(40)},candidate:null}); return e },
  'missing receipt':async () => { const e = await evidence(); e.root.child('campaign-0').write('part-0.json','{}'); return e },
  'missing checkpoint':async () => { const e = await evidence(); e.root.child('campaign-0').write('checkpoint.json','{}'); return e },
  'missing start':async () => { const e = await evidence(); e.root.save('start.json',{id,release:'2'.repeat(64)}); return e },
  'interval gap':async () => evidence({skip:[100,101,102]}),
  'power loss sample':async () => evidence({sample:k => k === 200 ? {ac:false} : {}}),
  'wall clock jump':async () => evidence({sample:k => k > 300 ? {wall:Date.now()+3600000+k} : {}}),
  'resumed interval':async () => { const e = await evidence(); e.root.log('recovery.started',{}); return e },
  'second interval':async () => { const e = await evidence(); e.root.log('interval.started',{wall:1,mono:1}); return e },
  'short window':async () => evidence({skip:Array.from({length:10},(_,i) => minutes-i)}),
  'inflated totals':async () => { const e = await evidence(); e.result.checked += 1; e.progress = {...e.progress,checked:e.progress.checked+1}; return e },
}

for (const [name,make] of Object.entries(cases)) test('zero credit for ' + name, async () => {
  const {root,progress,result} = await make()
  assert.throws(() => closeRun(root,progress,result))
  assert.ok(!root.has('result.json'))
})
