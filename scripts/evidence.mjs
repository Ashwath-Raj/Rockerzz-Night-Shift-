// Check the published extract, without opening or replacing private receipts.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { reader } from '../engine/files.mjs'
import { expectedBatch } from '../engine/campaign.mjs'

const id = 'qualification-GwFlah'
const revision = '63d040775896c0d03a11699c0ae8b38454aaa537'

export function reconcileLog(start,events,result,terminal) {
  assert.equal(start.id,id)
  assert.equal(start.revision,revision)
  const {event,pid,...closing} = events.at(-1)
  assert.equal(event,'run.closing')
  assert.deepEqual(closing,result)
  assert.deepEqual([result.id,result.revision,result.release,result.status,result.qualified,result.resumed],
    [id,revision,start.release,'window-complete',true,false])
  const lines = terminal.trimEnd().split(/\r?\n/)
  assert.equal(lines.pop(),'Qualification exit code = 0')
  assert.deepEqual(JSON.parse(lines.pop()),result)
  const names = new Set(events.map(e=>e.event))
  const pairs = lines.map(line=>line.split(' ',2))
  assert.deepEqual(pairs.filter(([,name])=>names.has(name)),events.map(e=>[e.at,e.event]))
  const requests = pairs.filter(([,name])=>name==='agent.request').length
  const partitions = pairs.filter(([,name])=>name==='partition.committed').length
  assert.equal(events[0].main,revision)
  assert.equal(events[0].event,'preflight.passed')
  assert.equal(events[1].event,'interval.started')
  assert.equal(events[1].release,start.release)
  let last = Date.parse(start.at)
  for (const row of events) {
    const now = Date.parse(row.at)
    assert.ok(row.pid===pid && now>=last && now-last<62000)
    last=now
  }
  const samples = events.filter(e=>e.event==='interval.sampled')
  assert.ok(samples.every(e=>e.ac===true) && events[1].ac===true)
  const elapsedMs = samples.at(-1).mono-events[1].mono
  assert.ok(elapsedMs>=21600000 && elapsedMs===result.elapsedMs)
  const rounds = events.filter(e=>e.event==='campaign.completed')
  const cursor = new Map()
  let checked = 0
  for (const [index,row] of rounds.entries()) {
    assert.equal(row.id,index)
    assert.equal(row.count,6)
    assert.equal(row.first,cursor.get(row.family)??0)
    let total = 0
    for (let i=0;i<row.count;i++) total+=expectedBatch(row.family,row.first+i).checked
    assert.equal(row.histories,total)
    checked+=total
    cursor.set(row.family,row.first+row.count)
  }
  assert.equal(checked,result.checked)
  assert.equal(rounds.length,result.rounds)
  assert.equal(partitions,rounds.length*6)
  assert.equal(requests,rounds.length*2)
  return {id,revision,elapsedMs,checked,rounds:rounds.length,requests,partitions}
}

export function published(root=process.cwd()) {
  const dir = reader(join(root,'runs','qualification',id))
  return [dir.read('start.json'),dir.events(),dir.read('result.json'),dir.text('terminal.log')]
}

if (import.meta.main) {
  const log = reconcileLog(...published())
  const duration = new Date(log.elapsedMs).toISOString().slice(11,19)
  console.log('ProofShift · public log cross-check passed · 22 Dec 2026')
  console.log(log.id,'·',log.revision.slice(0,7),'·',duration,'elapsed')
  console.log(log.requests,'Omega agent requests ·',log.rounds,'campaigns ·',log.partitions,'partitions')
  console.log(log.checked.toLocaleString('en-US'),'simulated refund histories · no code edits during qualification')
  console.log('Checked the published log and totals. Full checkpoints remain private.')
}
