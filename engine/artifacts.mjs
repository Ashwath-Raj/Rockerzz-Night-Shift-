import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, lstatSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { invoke } from '../sponsors/tirion.mjs'
import { regression } from './verification.mjs'

// Keep the executable patch within a single, side-effect-free expression.
// Reject extra tokens before importing the generated file anywhere.
export function validateKey(source) {
  const flat = source.replaceAll(/\s/g,'').replace(';}','}')
  const allowed = ['event', 'e', 'request', 'row'].flatMap(arg => {
    const prefix = 'exportfunctionrefundKey(' + arg + '){returnJSON.stringify(['
    return [
      prefix + arg + '.orderId,' + arg + '.entitlementId])}',
      prefix + arg + '.entitlementId,' + arg + '.orderId])}',
    ]
  })
  if (!allowed.includes(flat)) throw new Error('Unexpected key implementation')
}

export const keyFile = 'key.mjs'
export const testFile = 'retry.test.json'

export function checkSource(filename, source) {
  if (filename === keyFile) validateKey(source)
  else {
    assert.equal(filename, testFile)
    const data = JSON.parse(source)
    regression(data, () => 1)
  }
}

export function editFile({filename, prompt, model, log, attempt}) {
  const dir = mkdtempSync(join(tmpdir(), 'proofshift-edit-'))
  const home = join(dir, 'home')
  const work = join(dir, 'work')
  try {
    for (const path of [home, work]) mkdirSync(path, {mode:0o700})
    if (filename === keyFile) writeFileSync(join(work, filename),readFileSync('apps/payments/seed.mjs'))
    invoke({home, work, prompt, filename, model, log, attempt})
    const result = join(work, filename)
    const info = lstatSync(result)
    assert.ok(info.isFile() && info.nlink === 1 && info.size > 0 && info.size < 2048)
    const source = readFileSync(result, 'utf8')
    checkSource(filename, source)
    return source
  } finally {
    rmSync(dir,{recursive:true,force:true})
  }
}

export function repairPrompt(filename, diagnosis, cents, failed) {
  const retry = failed ? 'Your previous attempt did not satisfy the validator. ' : ''
  if (filename === testFile) return retry +
    'Use write_file now to create retry.test.json only. Write a single JSON regression test for a lost acknowledgement of a ' + cents +
    ' cent refund. Include exactly the fields orderId (a string), entitlementId (a string), cents (integer), outcomes (array of the two strings "lost" and "ack" in that order), expectedPosts (integer 1). No nesting. No commands. Answer DONE after writing.'
  return retry + 'Repair key.mjs now using your file editing tool. Independent replay found a duplicate refund after a lost acknowledgement. Investigator diagnosis: ' + diagnosis +
    '. Keep the named JavaScript export function refundKey(event). Replace the delivery key with a collision-safe JSON.stringify of the array [event.orderId, event.entitlementId]. Only this one function and its single return expression. Remove comments. No commands. After writing answer DONE.'
}
