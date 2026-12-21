import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { acOnline } from '../../engine/night.mjs'

test('AC telemetry must read exactly 0 or 1 before a run may launch', () => {
  const file = join(mkdtempSync(join(tmpdir(),'ac-')),'online')
  for (const [text,online] of [['1\n',true],['0\n',false]]) {
    writeFileSync(file,text)
    assert.equal(acOnline(file),online)
  }
  for (const text of ['', '2', 'yes', '1 1']) {
    writeFileSync(file,text)
    assert.throws(() => acOnline(file),/Unreadable AC telemetry/)
  }
  assert.throws(() => acOnline(file+'-missing'),/ENOENT/)
})

test('a bridged AC file that stops updating is refused', () => {
  const file = join(mkdtempSync(join(tmpdir(),'ac-')),'online')
  writeFileSync(file,'1')
  assert.equal(acOnline(file),true)
  const old = new Date(Date.now()-60000)
  utimesSync(file,old,old)
  assert.throws(() => acOnline(file),/Stale AC telemetry/)
  const future = new Date(Date.now()+60000)
  utimesSync(file,future,future)
  assert.throws(() => acOnline(file),/Stale AC telemetry/)
})
