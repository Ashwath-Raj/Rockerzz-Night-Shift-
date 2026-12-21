import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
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
