import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, writeFileSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

const command = (args,options={}) => spawnSync('bash',args,{encoding:'utf8',timeout:20000,...options})
function scratch(t) {
  const home = mkdtempSync(join(tmpdir(),'proofshift team '))
  t.after(()=>rmSync(home,{recursive:true,force:true}))
  const scripts = join(home,'scripts')
  mkdirSync(scripts)
  for (const file of ['collect-run.sh','receive-power.sh']) cpSync('scripts/'+file,join(scripts,file))
  return {home,options:{cwd:home,env:{...process.env,HOME:home}}}
}

test('operator entry point has no qualification or automatic retry mode',()=>{
  for (const mode of ['qualify','start','resume','queue','unknown']) {
    const result=command([resolve('scripts/team.sh'),mode])
    assert.notEqual(result.status,0)
    assert.match(result.stderr,/Usage/)
  }
})
test('guest refuses expired or malformed samples and preserves an offline reading',t=>{
  const {home,options}=scratch(t)
  const push=input=>command(['scripts/receive-power.sh'],{...options,input:input+'\n'})
  const now=Math.floor(Date.now()/1000)
  assert.equal(push(now+' 0').status,0)
  for(const input of [(now-90)+' 1',(now+90)+' 1',now+' bad',now+' 1 extra','']) assert.notEqual(push(input).status,0)
  assert.equal(readFileSync(join(home,'.proofshift/power/online'),'utf8'),'0')
})
test('only stopped single-ID evidence can be preserved and an incomplete record cannot verify',t=>{
  const {home,options}=scratch(t)
  const id='qualification-NoLog1'
  const dir=join(home,'runs/local',id)
  mkdirSync(dir,{recursive:true})
  writeFileSync(join(dir,'start.json'),'{}\n')
  writeFileSync(join(home,'.env.local'),'EXAMPLE=excluded\n')
  const run=(mode,name=id)=>command(['scripts/collect-run.sh',mode,name],options)
  for(const name of ['../'+id,'smoke-ABC123','qualification-ABC123']) assert.notEqual(run('preserve',name).status,0)
  const locked=spawnSync('flock',['runs/local','bash','scripts/collect-run.sh','preserve',id],options)
  assert.match(locked.stderr.toString(),/Another run is active/)
  const result=run('preserve')
  assert.equal(result.status,0,result.stderr)
  const out=join(home,readdirSync(home).find(x=>x.startsWith('ProofShift-')))
  assert.match(readFileSync(join(out,'UNVERIFIED.txt'),'utf8'),/Zero qualification credit/)
  const files=spawnSync('tar',['-tzf',join(out,'original.tar.gz')],{encoding:'utf8'})
  assert.deepEqual(files.stdout.trim().split('\n'),['runs/local/'+id+'/','runs/local/'+id+'/start.json'])
  assert.equal(spawnSync('sha256sum',['-c','SHA256SUMS'],{cwd:out}).status,0)
  // Give the verifier its real imports and a clean disposable Git root.
  symlinkSync(resolve('engine'),join(home,'engine'))
  const git=(...args)=>spawnSync('git',args,options).status
  assert.equal(git('init','-q'),0)
  writeFileSync(join(home,'.gitignore'),'*\n')
  const failed=run('verify')
  assert.notEqual(failed.status,0)
  assert.match(failed.stderr,/Run did not reconcile/)
  assert.deepEqual(readdirSync(dir),['start.json'])
  symlinkSync(join(home,'.env.local'),join(dir,'linked'))
  assert.notEqual(run('preserve').status,0)
})
