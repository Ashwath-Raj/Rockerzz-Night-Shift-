import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { decision } from '../../engine/team.mjs'
import { steps } from '../../engine/repair.mjs'
import { cycle } from '../../engine/frontier.mjs'
import { store } from '../../engine/store.mjs'
import { agentEnv } from '../../sponsors/tirion.mjs'
import { context, empty } from './crash-worker.mjs'

const malformed = ['', 'rm -rf /', 'null', '[]', '"lost"', '{}', '{"priority":"lost","command":"curl x"}',
  '{"priority":"LOST"}', '{"priority":["lost"]}', '{"__proto__":{"priority":"lost"}}', '{"priority":"lost"} trailing',
  '{"identity":"order+entitlement","x":1}', '{"family":"shared","next":"split"}', '{"family":"constructor"}']

test('only an exact offered decision passes', () => {
  assert.equal(decision('{"priority": "lost"}', 'priority', ['lost','same']), 'lost')
  for (const content of malformed) assert.throws(() => decision(content, 'priority', ['lost','same']), content)
})

// A state that records every write, so a rejected decision provably did nothing.
function recorder() {
  const writes = []
  return {writes, save:(...a) => writes.push(a), log:(...a) => writes.push(a), write:(...a) => writes.push(a),
    read:() => { throw new Error('read before validation') }, has:() => false, path:n => n}
}

test('repair tools refuse malformed model output before any action', async () => {
  for (const content of malformed) {
    const state = recorder()
    const [, search, , repair] = steps(state, false)
    assert.throws(() => search.execute({plan:content}))
    assert.throws(() => repair.execute({decision:content}))
    assert.deepEqual(state.writes, [], content)
  }
})

test('campaign audit refuses malformed choices and writes no receipt', async () => {
  for (const content of malformed) {
    const root = store(mkdtempSync(join(tmpdir(), 'proofshift-bound-')))
    const ctx = context('smoke-Bound1')
    await assert.rejects(cycle(root, ctx, empty(), () => {}, async (_state, _name, _input, sequence) => {
      sequence[1].execute({plan:content})
    }))
    assert.deepEqual(readdirSync(root.path('campaign-0')), [], content)
  }
})

test('Tirion gets no inherited secrets', () => {
  const marker = 'SYNTHETIC-SECRET-7f3a'
  const saved = {...process.env}
  Object.assign(process.env, {SONAR_TOKEN:marker, GITHUB_TOKEN:marker, OPENAI_API_KEY:marker, AWS_SECRET_ACCESS_KEY:marker})
  try {
    const env = agentEnv('/tmp/home', 'model')
    assert.ok(!JSON.stringify(env).includes(marker))
    assert.deepEqual(Object.keys(env).sort((a, b) => a.localeCompare(b)), ['HOME','LANG','OLLAMA_NUM_CTX','PATH',
      'TIRION_BUILD_BASE_MODEL','TIRION_BUILD_PROVIDER_PROFILE','TIRION_HOME','TIRION_OFFLINE'])
  } finally {
    for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k]
  }
})

test('run files never contain a secret, even inside a forwarded error', () => {
  const marker = 'SYNTHETIC-SECRET-9c1e'
  const saved = process.env.SONAR_TOKEN
  process.env.SONAR_TOKEN = marker
  try {
    const run = store(mkdtempSync(join(tmpdir(), 'redact-')))
    run.save('verify.rejected', {reason:'401 from sonarcloud.io with token '+marker})
    run.write('report.md', '# Report\n\nheader Authorization: Bearer '+marker+'\n')
    run.log('sonar.failed', {error:marker})
    for (const name of run.names()) {
      const text = readFileSync(join(run.dir, name), 'utf8')
      assert.ok(!text.includes(marker), name+' leaks the secret')
      assert.ok(text.includes('[redacted]'), name+' lost the redaction mark')
    }
  } finally {
    if (saved === undefined) delete process.env.SONAR_TOKEN
    else process.env.SONAR_TOKEN = saved
  }
})
