import test from 'node:test'
import assert from 'node:assert/strict'
import { allowedClient } from '../../engine/loopback.mjs'

const from=(remoteAddress,headers={host:'localhost:4173'})=>allowedClient({headers,socket:{remoteAddress}})

test('only loopback clients pass, including IPv4-mapped ones',()=>{
  for (const ip of ['127.0.0.1','::1','::ffff:127.0.0.1']) assert.equal(from(ip),true,ip)
  for (const ip of [undefined,'','10.0.0.5','::ffff:10.0.0.5','::ffff:','127.0.0.1::ffff:','::ffff:::ffff:127.0.0.1'])
    assert.equal(from(ip),false,String(ip))
})

test('a loopback address does not excuse a foreign host or origin',()=>{
  assert.equal(from('::ffff:127.0.0.1',{host:'example.com'}),false)
  assert.equal(from('::ffff:127.0.0.1',{host:'localhost:4173',origin:'http://example.com'}),false)
})
