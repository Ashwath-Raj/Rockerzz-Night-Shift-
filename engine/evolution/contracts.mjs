import assert from 'node:assert/strict'
import { createPublicKey, sign, verify } from 'node:crypto'
import { byCode, canonical, fingerprint } from '../identity.mjs'

export const identifier = /^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,95}$/
export const digest = /^[a-f0-9]{64}$/
export const priorities = ['lost', 'same', 'crash']

export function exact(value, keys) {
  assert.equal(Object.getPrototypeOf(value), Object.prototype)
  assert.deepEqual(Object.keys(value).sort(byCode), [...keys].sort(byCode), 'Unexpected fields')
}

export function configuration(value) {
  exact(value, ['priority'])
  assert.ok(priorities.includes(value.priority), 'Unsupported refund search priority')
  return value
}

export function keyId(key) {
  const publicKey = key.type === 'public' ? key : createPublicKey(key)
  assert.equal(publicKey.asymmetricKeyType, 'ed25519', 'Expected an Ed25519 key')
  return fingerprint(publicKey.export({type:'spki', format:'der'}).toString('base64url'))
}

export function signed(payload, key) {
  assert.equal(key.asymmetricKeyType, 'ed25519')
  return {payload, keyId:keyId(key),
    signature:sign(null, Buffer.from(canonical(payload)), key).toString('base64url')}
}

export function checkedSignature(envelope, publicKey) {
  exact(envelope, ['payload','keyId','signature'])
  assert.equal(envelope.keyId, keyId(publicKey), 'Unexpected signing key')
  assert.match(envelope.signature, /^[\w-]{86}$/)
  const signature = Buffer.from(envelope.signature, 'base64url')
  assert.equal(signature.toString('base64url'), envelope.signature)
  assert.ok(verify(null, Buffer.from(canonical(envelope.payload)), publicKey, signature), 'Invalid signature')
  return envelope.payload
}

export function validateDecision(payload, now) {
  const queued=payload.type==='proofshift.local.decision.v2'
  const common=['type','id','reviewer','repository','environment','parent','candidate','evaluation',
    'outcome','issuedAt','expiresAt','generation']
  exact(payload, queued?[...common,'request','source','rationale']:common)
  if (queued) {
    assert.match(payload.request,identifier)
    assert.match(payload.source,/^[a-f0-9]{40}$/)
    assert.ok(typeof payload.rationale==='string' && payload.rationale===payload.rationale.trim() &&
      payload.rationale.length>=4 && payload.rationale.length<=600 &&
      !/\p{C}/u.test(payload.rationale.replaceAll('\n','')),'Invalid review rationale')
  } else assert.equal(payload.type,'proofshift.local.decision.v1')
  for (const field of ['id','reviewer','repository','environment']) assert.match(payload[field], identifier)
  for (const field of ['parent','candidate','evaluation']) assert.match(payload[field], digest)
  assert.ok(['approve','reject'].includes(payload.outcome) || (queued && payload.outcome==='revise'))
  for (const field of ['issuedAt','expiresAt','generation']) assert.ok(Number.isSafeInteger(payload[field]))
  assert.ok(payload.issuedAt<=now && now<payload.expiresAt && payload.expiresAt-payload.issuedAt<=86400000,
    'Approval is expired or outside its validity window')
  assert.ok(payload.generation>=0)
  return payload
}
