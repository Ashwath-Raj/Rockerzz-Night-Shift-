import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkSource, keyFile, testFile, validateKey } from '../../engine/artifacts.mjs'

const key = readFileSync('apps/payments/key.mjs','utf8')
const regression = readFileSync('apps/payments/retry.test.json','utf8')

test('checked-in Tirion key and regression pass against the 200-cent witness',()=>{
  assert.doesNotThrow(()=>validateKey(key))
  assert.doesNotThrow(()=>validateKey('export function refundKey(row){return JSON.stringify([row.entitlementId,row.orderId])}'))
  assert.doesNotThrow(()=>validateKey('export function refundKey(e) { return JSON.stringify([e.orderId, e.entitlementId]); }'))
  assert.doesNotThrow(()=>checkSource(testFile,regression,200))
})

for (const [name,source] of Object.entries({
  'newline after return':'export function refundKey(event) {\n  return\n  JSON.stringify([event.orderId, event.entitlementId])\n}',
  'split keyword':'export function refundKey(event) { re turn JSON.stringify([event.orderId, event.entitlementId]) }',
  'split identifier':'export function refundKey(event) { return JSON.stringify([event.order Id, event.entitlementId]) }',
  'same field twice':'export function refundKey(event) { return JSON.stringify([event.orderId, event.orderId]) }',
  'mixed argument':'export function refundKey(event) { return JSON.stringify([e.orderId, event.entitlementId]) }',
  'comment':'export function refundKey(event) { /* x */ return JSON.stringify([event.orderId, event.entitlementId]) }',
  'extra statement':'export function refundKey(event) { globalThis.x=1; return JSON.stringify([event.orderId, event.entitlementId]) }',
  'seeded delivery key':readFileSync('apps/payments/seed.mjs','utf8'),
  'empty':'',
})) test('key rejects ' + name,()=>assert.throws(()=>checkSource(keyFile,source),/Unexpected key/))

const plain = JSON.parse(regression)
for (const [name,source,pattern] of [
  ['amount 123 against a 200-cent witness',JSON.stringify({...plain,cents:123}),/witness/],
  ['duplicate field',regression.replace('"cents": 200,','"cents": 123,\n  "cents": 200,'),/Non-canonical/],
  ['extra field',JSON.stringify({...plain,extra:1}),/deepStrictEqual|Expected/],
  ['escaped text',regression.replace('"orderId": "','"orderId": "\\u0041'),/Non-canonical/],
  ['malformed JSON','{"cents":200',/JSON/],
  ['empty file','',/JSON/],
]) test('regression rejects ' + name,()=>assert.throws(()=>checkSource(testFile,source,200),pattern))

test('regression requires a known witness amount',()=>{
  assert.throws(()=>checkSource(testFile,regression),/witness amount/)
})
