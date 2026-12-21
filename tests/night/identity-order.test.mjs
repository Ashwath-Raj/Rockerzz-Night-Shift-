import test from 'node:test'
import assert from 'node:assert/strict'
import { byCode, canonical } from '../../engine/identity.mjs'

test('byCode keeps the default sort order, so canonical identities do not change', () => {
  const keys = ['b', 'B', 'a', '_', 'Z', 'aa', 'a-b', 'a_b', '10', '9', 'é', 'e']
  assert.deepEqual([...keys].sort(byCode), [...keys].sort())
  assert.equal(canonical({b:1, B:2, a:{z:true, A:null}}), '{"B":2,"a":{"A":null,"z":true},"b":1}')
})
