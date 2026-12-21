import test from 'node:test'
import assert from 'node:assert/strict'
import { join,resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { chmodSync,mkdtempSync,rmSync,writeFileSync,readFileSync } from 'node:fs'

const script=resolve('scripts/proofshift-wsl.sh')
const run=(mode,env=process.env)=>spawnSync('bash',[script,mode],{cwd:tmpdir(),env,encoding:'utf8',timeout:20000})
test('Linux helper resolves its checkout from another directory and labels the offline workflow',()=>{
  const check=run('check')
  assert.equal(check.status,0,check.stderr)
  assert.match(check.stdout,/No live checks/)
  const demo=run('demo')
  assert.equal(demo.status,0,demo.stderr)
  assert.match(demo.stdout,/Offline demo/)
  assert.doesNotMatch(demo.stdout,/window-complete/)
  assert.notEqual(run('qualify').status,0)
})

test('launcher refuses native Windows Node, does not echo credentials and never launches qualification',t=>{
  const root=mkdtempSync(join(tmpdir(),'proofshift stub '))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  writeFileSync(join(root,'node'),'#!/bin/sh\ncase "$2" in *versions*) echo 24 ;; *) echo win32-x64 ;; esac\n')
  chmodSync(join(root,'node'),0o700)
  const marker='private-synthetic-v7'
  const p=run('preflight',{...process.env,PATH:root+':'+process.env.PATH,SONAR_TOKEN:marker})
  assert.notEqual(p.status,0)
  assert.match(p.stderr,/Linux Node/)
  assert.ok(!(p.stdout+p.stderr).includes(marker))
  const ps=readFileSync('scripts/ProofShift.ps1','utf8')
  assert.match(ps,/wsl\.exe --list --verbose/)
  assert.match(ps,/wsl\.exe --distribution \$Distro --exec bash --login -- \$scriptPath \$Mode/)
  assert.doesNotMatch(ps,/Invoke-Expression|--set-default|--install|Invoke-WebRequest/i)
})
