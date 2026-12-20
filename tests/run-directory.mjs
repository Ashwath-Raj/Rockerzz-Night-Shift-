import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { runDirectory } from '../sponsors/run-directory.mjs'

const project = process.cwd()
const fixture = mkdtempSync('.run-directory-test-')
try {
  process.chdir(fixture)
  mkdirSync('.proofshift')
  const valid = '.proofshift/omega-a1b2C3'
  mkdirSync(valid)
  assert.equal(runDirectory(valid), valid)
  writeFileSync('.proofshift/omega-abcdef', '')
  symlinkSync('omega-a1b2C3', '.proofshift/omega-123456', 'dir')
  for (const invalid of [
    undefined,
    'runs/sponsor-spike',
    '.proofshift/omega-123456',
    '.proofshift/omega-abcdef',
    '.proofshift/omega-Missing',
    valid + '/..',
    valid + '/checkpoint.json',
  ]) assert.throws(() => runDirectory(invalid), /Unknown run directory/)
} finally {
  process.chdir(project)
  rmSync(fixture, { recursive: true, force: true })
}
console.log('Run directory checks passed')
