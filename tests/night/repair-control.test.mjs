import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { withRun } from '../../engine/runs.mjs'

const cli = resolve('engine/repair.mjs')
const sandbox = () => mkdtempSync(join(tmpdir(),'proofshift-repair-'))
const run = (cwd,...args) => spawnSync(process.execPath,[cli,...args],{cwd,encoding:'utf8',timeout:20000})
const repair = (cwd,id) => {
  const dir = join(cwd,'.proofshift','repairs',id)
  mkdirSync(dir,{recursive:true})
  return dir
}

test('resume and stop require an explicit, safe repair ID',()=>{
  const cwd = sandbox()
  for (const args of [['resume'],['resume','../x'],['resume','refund-abcdef'],['stop'],['stop','repair-abc'],['stop','repair-nonexs'],['merge']]) {
    const result = run(cwd,...args)
    assert.notEqual(result.status,0,args.join(' '))
  }
  assert.ok(!existsSync(join(cwd,'.proofshift','latest-repair')))
})

test('operator stop is recorded once, outside the run lock',()=>{
  const cwd = sandbox()
  const dir = repair(cwd,'repair-Stop01')
  assert.equal(run(cwd,'stop','repair-Stop01').status,0)
  assert.ok(existsSync(join(dir,'stop.json')))
  assert.notEqual(run(cwd,'stop','repair-Stop01').status,0)
})

// The cases below take the Linux flock run lock, like the campaign runner.
test('stopped, closed and concurrently held repairs cannot dispatch', async ()=>{
  const cwd = sandbox()
  repair(cwd,'repair-Stop02')
  writeFileSync(join(cwd,'.proofshift','repairs','repair-Stop02','stop.json'),'{}')
  let result = run(cwd,'resume','repair-Stop02')
  assert.notEqual(result.status,0)
  assert.match(result.stderr,/Operator stop/)

  const closed = repair(cwd,'repair-Done01')
  writeFileSync(join(closed,'result.json'),'{}')
  result = run(cwd,'resume','repair-Done01')
  assert.match(result.stderr,/already closed/)

  repair(cwd,'repair-Busy01')
  await withRun(join(cwd,'.proofshift','repairs'),{mode:'resume',id:'repair-Busy01'},async () => {
    result = run(cwd,'resume','repair-Busy01')
  })
  assert.match(result.stderr,/Another run is active/)
})
