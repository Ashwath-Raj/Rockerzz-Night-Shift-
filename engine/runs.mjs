import assert from 'node:assert/strict'
import { closeSync, lstatSync, mkdirSync, mkdtempSync, openSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { basename, join } from 'node:path'
import { store } from './store.mjs'

// Linux flock is tied to the shared open file description. The parent retains
// the descriptor through the entire run. Process death releases it automatically.
export async function withRun(base, command, work) {
  mkdirSync(base, {recursive:true, mode:0o700})
  assert.ok(lstatSync(base).isDirectory())
  const fd = openSync(base, 'r')
  try {
    const lock = spawnSync('/usr/bin/flock', ['--exclusive','--nonblock','3'],
      {stdio:['ignore','ignore','ignore',fd]})
    if (lock.status === 1) throw new Error('Another run is active')
    assert.equal(lock.status, 0, 'Cannot acquire run lock')
    const resume = command.mode === 'resume'
    let dir
    if (resume) {
      assert.match(command.id, /^(smoke|qualification|repair)-[a-zA-Z0-9]{6}$/)
      dir = join(base, command.id)
      assert.ok(lstatSync(dir).isDirectory(), 'Invalid resume directory')
    } else {
      assert.ok(['smoke','qualification','repair'].includes(command.mode))
      dir = mkdtempSync(join(base, command.mode + '-'))
    }
    const root = store(dir)
    if (root.has('result.json')) throw new Error('Run already closed')
    return await work(root, basename(dir), resume)
  } finally {
    closeSync(fd)
  }
}
