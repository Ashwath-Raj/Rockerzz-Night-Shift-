import { store } from '../../engine/store.mjs'
import { audit, cycle, initial } from '../../engine/frontier.mjs'
import { expectedBatch } from '../../engine/campaign.mjs'
import { closeRun } from '../../engine/night.mjs'
import { withRun } from '../../engine/runs.mjs'

export const context = id => ({id,release:'1'.repeat(64),initial:'shared',width:1})
export const empty = () => initial('shared')

// A deterministic stand-in for the model, with the real checkpoint store,
// receipt validation, progress writes, event stream and closure path.
export function advance(root, ctx, execute = expectedBatch) {
  const progress = empty()
  return cycle(root,ctx,progress,() => {},async (state,name,input) => {
    const summary = audit(state,ctx,progress,'shared',execute)
    const node = value => ({content:JSON.stringify(value)})
    state.save('checkpoint.json',{phase:'finished',createdAt:new Date().toISOString(),nextNodeIds:[],
      completedNodeIds:['input','choose','audit','review','final'],
      state:{input,nodes:{choose:node({family:'shared'}),audit:{ok:true,...node(summary)},
        review:node({family:'split'}),final:JSON.stringify({family:'split'})}}})
  })
}

if (import.meta.main) {
  const [base,when,file] = process.argv.slice(2)
  await withRun(base,{mode:'qualification'},async ({dir},id) => {
    const root = store(dir,(edge,name) => {
      if (when === edge && name === file) process.kill(process.pid,'SIGKILL')
    })
    const ctx = context(id)
    const progress = await advance(root,ctx)
    // Without durable interval evidence the fixture can only close unqualified.
    closeRun(root,progress,{...ctx,rounds:1,checked:progress.checked,status:'smoke-passed',qualified:false,
      resumed:false,revision:'a'.repeat(40),elapsedMs:0})
  })
}
