import test from 'node:test'
import assert from 'node:assert/strict'
import { makeReader } from '../../sponsors/sonar.mjs'

const secret = 'SYNTHETIC-SECRET-7f3a'
const env = {SONAR_TOKEN:secret, GITHUB_TOKEN:'gh-' + secret}
function capture(replies) {
  const calls = []
  const fetchImpl = async (url, init) => {
    calls.push({url, init})
    const next = replies.shift()
    if (next instanceof Error) throw next
    return {ok:next.status < 300, status:next.status, json:async () => {
      if (next.body === undefined) throw new SyntaxError('bad')
      return next.body
    }}
  }
  return {calls, read:makeReader({env, fetchImpl, wait:async () => {}})}
}
const leaks = (value) => JSON.stringify(value).includes(secret)

test('each token reaches only its own host, as a header, never in the URL', async () => {
  const {calls, read} = capture([{status:200,body:{a:1}},{status:200,body:{b:2}},{status:200,body:{c:3}}])
  assert.deepEqual(await read('https://sonarcloud.io/api/x?y=1'), {a:1})
  await read('https://api.sonarcloud.io/analysis/z')
  await read('https://api.github.com/repos/r')
  assert.deepEqual(calls.map(c => c.init.headers.authorization),
    ['Bearer ' + secret, 'Bearer ' + secret, 'Bearer gh-' + secret])
  assert.ok(calls.every(c => !c.url.includes(secret) && c.init.redirect === 'error'))
})

test('forbidden destinations are refused before any request', async () => {
  const {calls, read} = capture([])
  for (const url of ['http://sonarcloud.io/api/x', 'https://evil.example/api', 'https://sonarcloud.io.evil.example/',
    'https://github.com/x', 'file:///etc/passwd'])
    await assert.rejects(read(url), /Refused destination/)
  assert.equal(calls.length, 0)
})

test('no token means no authorization header', async () => {
  const calls = []
  const read = makeReader({env:{}, fetchImpl:async (url, init) => (calls.push(init), {ok:true,status:200,json:async () => ({})})})
  await read('https://sonarcloud.io/api/x')
  assert.equal(calls[0].headers.authorization, undefined)
})

test('429, 5xx and timeouts retry a bounded number of times', async () => {
  for (const failure of [{status:429},{status:500},{status:503},new Error('timeout ' + secret)]) {
    const {calls, read} = capture([failure, failure, {status:200,body:{ok:1}}])
    assert.deepEqual(await read('https://sonarcloud.io/api/x'), {ok:1})
    assert.equal(calls.length, 3)
    const exhausted = capture([failure, failure, failure, {status:200,body:{}}])
    const error = await exhausted.read('https://sonarcloud.io/api/x').catch(e => e)
    assert.equal(exhausted.calls.length, 3)
    assert.ok(error instanceof Error && !leaks(error.message) && !leaks(error.stack))
  }
})

test('401, 403 and 404 fail at once, and malformed JSON is rejected, without the secret', async () => {
  for (const status of [401, 403, 404]) {
    const {calls, read} = capture([{status}])
    const error = await read('https://sonarcloud.io/api/x').catch(e => e)
    assert.match(error.message, new RegExp('HTTP ' + status))
    assert.equal(calls.length, 1)
    assert.ok(!leaks(error.message))
  }
  const {read} = capture([{status:200}])
  await assert.rejects(read('https://sonarcloud.io/api/x'), /malformed JSON/)
})
