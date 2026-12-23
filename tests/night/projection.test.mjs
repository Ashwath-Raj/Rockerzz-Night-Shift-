import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, readdirSync, renameSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { listRuns, readRun } from '../../engine/projection.mjs'

const secret = 'SYNTHETIC-SECRET-7f3a'
function fixture() {
  const root = mkdtempSync(join(tmpdir(),'proofshift-view-'))
  const repair = join(root,'.proofshift','repairs','repair-View01')
  mkdirSync(repair,{recursive:true})
  for (const name of ['events.jsonl','checkpoint.json','verified.json']) cpSync('runs/milestone/'+name,join(repair,name))
  writeFileSync(join(repair,'result.json'),JSON.stringify({status:'local-pass',sonar:'pending',token:secret}))
  writeFileSync(join(repair,'key.mjs.receipt'),JSON.stringify({hash:'a'.repeat(64),attempt:1,session:'s1',cents:200,source:'x',env:{SONAR_TOKEN:secret}}))
  const run = join(root,'runs','local','smoke-View02')
  mkdirSync(run,{recursive:true})
  writeFileSync(join(run,'start.json'),JSON.stringify({at:'2026-12-21T00:00:00.000Z',release:'1'.repeat(64),revision:'a'.repeat(40),secret}))
  writeFileSync(join(run,'progress.json'),JSON.stringify({rounds:1,checked:107328,cursor:{shared:1,split:0,boundary:0},next:'split'}))
  writeFileSync(join(run,'events.jsonl'),JSON.stringify({at:'2026-12-21T00:00:01.000Z',event:'campaign.completed',pid:1,checked:107328,nested:{secret}})+'\n')
  mkdirSync(join(root,'runs','local','smoke-View02','campaign-0'))
  mkdirSync(join(root,'runs','local','not-a-run'))
  return root
}

test('lists closed and interrupted runs with only whitelisted fields', () => {
  const root = fixture()
  const runs = listRuns(root, Date.parse('2026-12-22T00:00:00Z'))
  assert.deepEqual(runs.map(r => [r.id,r.state]).sort(), [['repair-View01','closed'],['smoke-View02','interrupted']])
  const repair = readRun('repair-View01',root)
  assert.equal(repair.result.status,'local-pass')
  assert.equal(repair.edits.key.session,'s1')
  assert.equal(repair.recovered,true)
  const smoke = readRun('smoke-View02',root)
  assert.equal(smoke.progress.checked,107328)
  assert.equal(smoke.campaigns,1)
  assert.ok(!JSON.stringify([runs,repair,smoke]).includes(secret))
  assert.ok(!JSON.stringify(repair).includes('"source"'))
})

test('unknown, malformed and traversal IDs read nothing', () => {
  const root = fixture()
  for (const id of ['../repairs/repair-View01','repair-View01/../x','..','repair-Nope99','smoke-View02/events.jsonl',
    'qualification-%2e%2e','not-a-run','', null, '/etc/passwd', 'C:\\Windows'])
    assert.equal(readRun(id,root),null)
})

test('reading never writes or creates files', () => {
  const root = fixture()
  const snapshot = dir => readdirSync(dir,{recursive:true}).map(n => n + ':' + statSync(join(dir,n)).mtimeMs).sort()
  const before = snapshot(root)
  listRuns(root); readRun('repair-View01',root); readRun('smoke-View02',root)
  assert.deepEqual(snapshot(root),before)
  assert.deepEqual(listRuns(mkdtempSync(join(tmpdir(),'proofshift-none-'))),[])
})

test('repair detail shows Omega steps and accepted bytes beside the seed', () => {
  const root = fixture()
  const repair = readRun('repair-View01',root)
  assert.deepEqual(repair.graph.map(s => s.state).slice(0,1), ['done'])
  assert.ok(repair.graph.every(s => typeof s.id === 'string' && ['done','next'].includes(s.state)))
  assert.ok(repair.graph.some(s => s.owner && s.owner !== 'omega' && s.owner !== 'tool'))
  const [key] = repair.diffs
  assert.equal(key.file,'key.mjs')
  assert.match(key.before,/export function refundKey/)
  assert.equal(key.after,'[invalid source withheld]')
  assert.ok(!JSON.stringify(key).includes('"x"'))
  assert.ok(!JSON.stringify(repair.diffs).includes(secret))
  assert.equal(listRuns(root).find(r => r.id === 'repair-View01').graph, undefined)
})

test('a linked evidence base is refused, not followed', () => {
  for (const base of ['.proofshift', join('runs','local')]) {
    const root = fixture()
    const real = join(root, 'elsewhere')
    renameSync(join(root, base), real)
    symlinkSync(real, join(root, base), 'junction') // junction: no admin rights needed on Windows
    assert.throws(() => listRuns(root), /linked evidence base/)
    assert.throws(() => readRun(base === '.proofshift' ? 'repair-View01' : 'smoke-View02', root), /linked evidence base/)
  }
})

test('the live ledger uses verified repair bytes and disappears if the witness changes', async t => {
  const { repairFixture } = await import('./repair-fixture.mjs')
  const { rmSync } = await import('node:fs')
  const root=mkdtempSync(join(tmpdir(),'proofshift-ledger-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const repair=repairFixture(root)
  const {ledger,integrity}=readRun(repair.id,root)
  assert.equal(integrity,'verified')
  assert.equal(ledger.approved,500)
  assert.deepEqual(ledger.steps.filter(row=>row.duplicate),[
    {event:'commit',before:700,after:500,duplicate:true},
  ])
  assert.equal(listRuns(root)[0].ledger,undefined)
  repair.update('witness.json', witness=>{witness.explored++})
  assert.equal(readRun(repair.id,root).ledger,undefined)
})

test('evidence search returns cited same-revision matches and no fabricated conclusions', async t => {
  const { repairFixture }=await import('./repair-fixture.mjs')
  const { rmSync }=await import('node:fs')
  const { graphFor,searchEvidence }=await import('../../engine/evidence-graph.mjs')
  const root=mkdtempSync(join(tmpdir(),'proofshift-cited-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const repair=repairFixture(root)
  const graph=graphFor(readRun(repair.id,root))
  const answer=searchEvidence(graph,'duplicate refund')
  assert.equal(answer.integrity,'verified')
  assert.equal(answer.matches[0].id,'refund-ledger')
  assert.equal(answer.matches[0].reference,'witness.json + verified.json')
  assert.ok(answer.matches.every(node=>node.revision===graph.revision))
  assert.deepEqual(searchEvidence(graph,'nonexistentword').matches,[])
  repair.update('witness.json',witness=>{witness.explored++})
  assert.ok(!graphFor(readRun(repair.id,root)).nodes.some(node=>node.type==='ledger'))
})
