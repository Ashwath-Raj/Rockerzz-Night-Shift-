import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { parseEnv } from 'node:util'
import { configurePower } from '../../scripts/configure-power.mjs'

test('power setup shares .env.local and preserves existing credentials and explicit settings', t => {
  const dir = mkdtempSync(join(tmpdir(), 'proofshift-config-'))
  t.after(() => rmSync(dir, {recursive:true, force:true}))
  const file = join(dir, '.env.local')
  const previous = 'GEMINI_API_KEY=synthetic-key\n# note\nSONAR_TOKEN=synthetic-token'
  const marker = '/mnt/c/Users/Test User/ac/online'
  writeFileSync(file, previous, {mode:0o600})
  configurePower(file, marker)
  const updated = readFileSync(file, 'utf8')
  assert.ok(updated.startsWith(previous + '\n'))
  assert.deepEqual(parseEnv(updated), {...parseEnv(previous), PROOFSHIFT_AC_PATH:marker})
  configurePower(file, '/sys/class/power_supply/AC/online')
  assert.equal(readFileSync(file, 'utf8'), updated)

  const link = join(dir, 'linked')
  symlinkSync(file, link)
  assert.throws(() => configurePower(link, marker))
  const fresh = join(dir, 'fresh')
  configurePower(fresh, marker)
  assert.equal(statSync(fresh).mode & 0o777, 0o600)
  assert.equal(parseEnv(readFileSync(fresh, 'utf8')).PROOFSHIFT_AC_PATH, marker)
})
