import test from 'node:test'
import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempSync, readFileSync, rmSync, readdirSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { store } from '../../engine/store.mjs'
import { PrivateJournal } from '../../engine/journal.mjs'
import { assertPublishable, sanitized } from '../../engine/redact.mjs'
import { handover } from '../../engine/handover.mjs'
import { listRuns, readRun } from '../../engine/projection.mjs'
import { repairFixture } from './repair-fixture.mjs'
import { record } from '../../engine/proposal.mjs'

function temp(t) {
  const root=mkdtempSync(join(tmpdir(),'proofshift export '))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  return root
}
const read=file=>readFileSync(file,'utf8')
const hidden=(data,markers)=>{for (const s of markers) assert.ok(!data.includes(s),'A synthetic marker escaped')}

test('nested fields, escaped values, stacks, journal and all store output are masked without hiding IDs',async t=>{
  const root=temp(t)
  const state=store(root)
  const value='v4"+$?a'
  process.env.CANARY_TOKEN=value
  process.env.CANARY_SECRET='q7!'
  const markers=[value,JSON.stringify(value).slice(1,-1),encodeURIComponent(value),
    Buffer.from(value).toString('base64'),Buffer.from(value).toString('base64url'),'q7!']
  t.after(()=>{delete process.env.CANARY_TOKEN;delete process.env.CANARY_SECRET})
  const text=markers.join(' ')
  const fields={issues:[{accessToken:'other-marker',stack:'other-marker',error:new Error(text)}],
    text,tokens:{total:88},session:'sess_abc',analysis:{key:'analysis-7'},digest:'a'.repeat(64)}
  const view=sanitized(fields)
  assert.deepEqual([view.tokens,view.session,view.analysis,view.digest],[fields.tokens,fields.session,fields.analysis,fields.digest])
  assert.throws(()=>assertPublishable(text),/Sensitive/)
  state.save('checkpoint.json',fields)
  state.save('result.tmp',fields)
  state.log('test.failed',fields)
  state.write('report.md',text)
  const row=JSON.parse(read('runs/milestone/journal.jsonl').split('\n')[0])
  row.metadata.detail=fields
  const journal=new PrivateJournal(join(root,'journal.json'))
  await assert.rejects(journal.save(row),/fingerprint mismatch/)
  // Construct a fresh journal input for this synthetic payload. The SDK
  // computes its own identity and content fingerprints after masking.
  const {fingerprint,identityFingerprint,...fresh}=row
  await journal.save(fresh)
  for(const file of ['report.md','checkpoint.json','result.tmp','events.jsonl','journal.json']) {
    const raw=read(join(root,file))
    hidden(raw,[...markers,'other-marker'])
    assert.ok(raw.includes('[redacted]'))
  }
  const cli=spawnSync(process.execPath,[resolve('engine/repair.mjs'),'stop',value],{cwd:root,encoding:'utf8'})
  assert.equal(cli.status,1)
  hidden(cli.stderr+cli.stdout,markers)
})

test('legacy data, saved proposal, diff and errors stay private across list, detail and exclusive handover export',t=>{
  const root=temp(t)
  const f=repairFixture(root)
  const marker='test-marker-'+process.pid
  process.env.LEGACY_TOKEN=marker
  t.after(()=>{delete process.env.LEGACY_TOKEN})
  f.raw('events.jsonl',f.state.text('events.jsonl')+JSON.stringify({event:'edit.rejected',at:new Date().toISOString(),status:marker,
    stack:marker,nested:{password:marker},attempt:2})+'\n')
  const p=record(f.dir)
  f.save('proposal.json',{...p,title:marker,stack:marker})
  f.update('retry.test.json.receipt',r=>{r.source=r.source.replace(JSON.parse(r.source).orderId,marker)})
  const run=readRun(f.id,root)
  assert.equal(run.proposal.title,p.title)
  assert.match(run.diffs[1].after,/redacted/)
  assert.notEqual(run.integrity,'verified')
  hidden(JSON.stringify([run,listRuns(root)]),[marker])
  const path=join(root,'out')
  const report=handover(f.id,path,root)
  assert.match(report,/Edit rejected · attempt 2/)
  assert.match(report,/events.jsonl#L/)
  assert.equal(read(join(path,'report.md')),report)
  assert.deepEqual(readdirSync(path).sort(),['references.json','report.md'])
  for(const file of readdirSync(path)) hidden(read(join(path,file)),[marker])
  assert.throws(()=>handover(f.id,path,root))
  assert.throws(()=>handover('../x',undefined,root))
})

test('real archived events in a bound test run are cited, including the worker interruption and verification',t=>{
  const root=temp(t)
  const f=repairFixture(root)
  const report=handover(f.id,undefined,root)
  for(const value of [f.id,f.release.digest,f.state.read('key.mjs.receipt').hash,
    'Worker killed by SIGKILL','Omega resumed','3354','107328','No linked analysis','No attributable decision'])
    assert.ok(report.includes(value))
  for(const {label,reference} of readRun(f.id,root).moth) {
    const line=reference.match(/^events.jsonl#L(\d+)/)
    if (line && label.includes('T')) assert.equal(label,f.state.events()[Number(line[1])-1].at)
  }
})

test('partial and failed runs do not invent recovery, edits, gates, approval or completion',t=>{
  const root=temp(t)
  const id='repair-NoWork'
  const path=join(root,'.proofshift/repairs',id)
  const state=store(path)
  state.log('tirion.started',{attempt:2})
  const partial=handover(id,undefined,root)
  assert.match(partial,/pending/)
  assert.match(partial,/Retry · attempt 2/)
  assert.doesNotMatch(partial,/Recorded acceptance|Omega resumed|Verified at/)
  writeFileSync(join(path,'result.json'),'{"status":"failed"}')
  const failed=handover(id,undefined,root)
  assert.match(failed,/failed/)
  assert.match(failed,/No linked analysis/)
  assert.match(failed,/Hold\./)
})
