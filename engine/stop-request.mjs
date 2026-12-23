import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { reader, recordPath } from './files.mjs'

const bases={workers:'.proofshift/partition-workers',campaign:'runs/local'}
const ids={workers:/^smoke-[a-zA-Z0-9]{6}$/,campaign:/^(?:smoke|qualification)-[a-zA-Z0-9]{6}$/}

export function requestRunStop(root,kind,id) {
  assert.ok(Object.hasOwn(bases,kind) && ids[kind].test(id),'Invalid run')
  const run=reader(join(root,bases[kind],id))
  assert.equal(run.read('start.json').id,id,'Run identity changed')
  assert.ok(!run.has('result.json') && !run.has('closing.json'),'Run already closed or closing')
  const file=recordPath(run.dir,'stop.json')
  try {
    writeFileSync(file,JSON.stringify({id,at:new Date().toISOString(),by:'operator'}),{flag:'wx',mode:0o600,flush:true})
  } catch (error) {
    if (error.code!=='EEXIST') throw error
  }
  return {id,requested:true}
}
