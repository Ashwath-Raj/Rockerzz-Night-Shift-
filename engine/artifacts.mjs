import { assertPublishable } from './redact.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, lstatSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { invoke } from '../sponsors/tirion.mjs'
import { regression } from './verification.mjs'

// Keep the executable patch within a single, side-effect-free expression.
// Match tokens, not whitespace-stripped text: a line break after return would
// make it return undefined, and split words must not join into keywords.
const keyShape = /^\s*export\s+function\s+refundKey\s*\(\s*(event|e|request|row)\s*\)\s*\{\s*return[ \t]+JSON\s*\.\s*stringify\s*\(\s*\[\s*\1\s*\.\s*(orderId|entitlementId)\s*,\s*\1\s*\.\s*(orderId|entitlementId)\s*\]\s*\)\s*(?:;\s*)?\}\s*$/
export function validateKey(source) {
  const match = keyShape.exec(source)
  if (!match || match[2] === match[3]) throw new Error('Unexpected key implementation')
  return event => JSON.stringify([event[match[2]],event[match[3]]])
}

export const keyFile = 'key.mjs'
export const testFile = 'retry.test.json'

// The regression must use the witness amount and plain canonical JSON:
// duplicate fields would otherwise collapse silently in JSON.parse.
export function checkSource(filename, source, cents) {
  if (filename === keyFile) return validateKey(source)
  assert.equal(filename, testFile)
  const data = JSON.parse(source)
  assert.equal(source.replaceAll(/\s/g,''), JSON.stringify(data), 'Non-canonical regression JSON')
  assert.ok(Number.isSafeInteger(cents) && cents > 0, 'Missing witness amount')
  assert.equal(data.cents, cents, 'Regression amount differs from witness')
  regression(data, () => 1)
}

export function editFile({filename, prompt, model, log, attempt, cents, cloud}) {
  const dir = mkdtempSync(join(tmpdir(), 'proofshift-edit-'))
  const home = join(dir, 'home')
  const work = join(dir, 'work')
  try {
    for (const path of [home, work]) mkdirSync(path, {mode:0o700})
    if (filename === keyFile) writeFileSync(join(work, filename),readFileSync('apps/payments/seed.mjs'))
    const session = invoke({home, work, prompt, filename, model, log, attempt, cloud})
    const result = join(work, filename)
    const info = lstatSync(result)
    assert.ok(info.isFile() && info.nlink === 1 && info.size > 0 && info.size < 2048)
    const source = readFileSync(result, 'utf8')
    assertPublishable(source)
    checkSource(filename, source, cents)
    return {source, session}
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
