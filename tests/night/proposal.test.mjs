import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { propose, record } from '../../engine/proposal.mjs'
import { readRun } from '../../engine/projection.mjs'

const copy = () => {
  const dir = mkdtempSync(join(tmpdir(), 'proofshift-prop-'))
  cpSync('runs/milestone/events.jsonl', join(dir, 'events.jsonl'))
  return dir
}

test('every citation points at the exact recorded line', () => {
  const dir = copy()
  const p = propose(dir)
  assert.equal(p.status, 'inactive')
  assert.equal(p.activated, false)
  const lines = readFileSync(join(dir, 'events.jsonl'), 'utf8').split('\n')
  for (const e of p.evidence) {
    assert.equal(createHash('sha256').update(lines[e.line - 1]).digest('hex'), e.sha256)
    assert.equal(JSON.parse(lines[e.line - 1]).event, e.event)
  }
  assert.deepEqual(p.measured.map(m => m.explored), [3, 4, 4])
  assert.ok(p.limitations.length && p.costs.length)
})

test('missing or irreproducible evidence yields no proposal', () => {
  const dir = copy()
  const file = join(dir, 'events.jsonl')
  const text = readFileSync(file, 'utf8')
  writeFileSync(file, text.replace('"explored":3', '"explored":2'))
  assert.throws(() => propose(dir), /does not reproduce/)
  writeFileSync(file, text.split('\n').filter(l => !l.includes('verification.passed')).join('\n'))
  assert.throws(() => propose(dir), /evidence is missing/)
})

test('recording writes one file in the run and nothing in the repository', () => {
  const git = (...a) => execFileSync('git', a, {encoding:'utf8'})
  const before = [git('status', '--porcelain'), git('rev-parse', 'HEAD'), git('branch', '--list')]
  const dir = copy()
  const first = record(dir)
  assert.deepEqual(record(dir), first)
  assert.deepEqual(readdirSync(dir).sort(), ['events.jsonl', 'proposal.json'])
  assert.deepEqual([git('status', '--porcelain'), git('rev-parse', 'HEAD'), git('branch', '--list')], before)
  writeFileSync(join(dir, 'proposal.json'), JSON.stringify({...first, activated:true}))
  assert.throws(() => record(dir), /different proposal/)
})

test('the run page shows the proposal with only known fields', () => {
  const root = mkdtempSync(join(tmpdir(), 'proofshift-prop-view-'))
  const dir = join(root, '.proofshift', 'repairs', 'repair-Prop01')
  cpSync('runs/milestone', dir, {recursive:true, filter:src => !src.endsWith('.receipt')})
  const p = propose(dir)
  writeFileSync(join(dir, 'proposal.json'), JSON.stringify({...p, secret:'x', evidence:p.evidence.map(e => ({...e, raw:'x'}))}))
  const shown = readRun('repair-Prop01', root).proposal
  assert.equal(shown.title, p.title)
  assert.deepEqual(shown.evidence, p.evidence)
  assert.ok(!JSON.stringify(shown).includes('"x"'))
})
