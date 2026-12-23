import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { join } from 'node:path'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { published, reconcileLog } from '../../scripts/evidence.mjs'

const script = 'scripts/record.mjs'
const restart = id=>spawnSync(process.execPath,[script,'resume',id],{encoding:'utf8',timeout:60000})

test('public evidence reconciles campaigns, durations, terminal output and release',()=>{
  const data = published()
  assert.equal(reconcileLog(...data).checked,493265664)
  for (const change of [
    ([start])=>{ start.revision='f'.repeat(40) },
    ([,events])=>{ events[2].first++ },
    ([,events])=>{ events[2].histories++ },
    ([,events])=>{ events[3].ac=false },
    ([,,result])=>{ result.checked++ },
    parts=>{ parts[3]=parts[3].replace('agent.request','missing') },
  ]) {
    const copy = structuredClone(data)
    change(copy)
    assert.throws(()=>reconcileLog(...copy))
  }
})

test('stop the entire recording, reject changed state and resume once in a new process',async t=>{
  const child = spawn(process.execPath,[script],{timeout:60000})
  const exited = once(child,'exit')
  t.after(()=>{ if (child.exitCode===null && !child.killed) child.kill('SIGKILL') })
  let text = ''
  for await (const chunk of child.stdout) {
    text+=chunk
    if (/resume take-\w{6}/.test(text)) {
      child.kill('SIGKILL')
      break
    }
  }
  await exited
  const id = text.match(/resume (take-[a-zA-Z0-9]{6})/)?.[1]
  assert.ok(id,text)
  const root = join('.proofshift','recordings',id)
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const file = join(root,'checkpoint.json')
  const original = readFileSync(file,'utf8')
  const checkpoint = JSON.parse(original)
  checkpoint.state.input.hashes.reverse()
  writeFileSync(file,JSON.stringify(checkpoint))
  assert.notEqual(restart(id).status,0)
  writeFileSync(file,original)
  const second = restart(id)
  assert.equal(second.status,0,second.stdout+second.stderr)
  const label = text.match(/saved checkpoint ([a-f0-9]{16})/)?.[1]
  assert.ok(label && second.stdout.includes('Restoring checkpoint '+label))
  assert.ok(!(text+second.stdout).includes(checkpoint.id))
  assert.equal(JSON.parse(readFileSync(join(root,'result.json'),'utf8')).restored,checkpoint.id)
  assert.match(second.stdout,/107,328 new histories/)
  assert.doesNotMatch(second.stdout,/refund.checked|agent.request|tirion.started/)
  assert.notEqual(restart(id).status,0)
  assert.notEqual(restart('../'+id).status,0)
})
