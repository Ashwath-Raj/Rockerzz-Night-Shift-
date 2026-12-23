import { apiKey, hosted } from './hosted.mjs'
import { safeErrors, assertPublishable, sanitized, redact } from '../engine/redact.mjs'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const target = 'divergence.mjs'
const request =
  'Create one file named divergence.mjs in the current directory. Use your file writing tool now. Start the file with exactly the declaration export function firstDivergence(rows) { and implement the body. Given an array of records with numeric original and candidate fields, return the first record where those fields differ, or null if there is no difference. No dependencies. No other files. Do not run commands. After writing, answer DONE.'
const correction =
  'The independent test failed because divergence.mjs is missing the required named export firstDivergence. Edit divergence.mjs now. Rename the exported function to exactly firstDivergence (lowercase f, uppercase D). Keep its body and behavior. Do not use shell commands or change any other file. Reply DONE when you have edited the file.'

export function digest(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}

// Only the candidate, the independent checks and the public fixture enter this namespace.
export function checkCandidate(file) {
  const info = lstatSync(file)
  assert.ok(
    info.isFile() && info.nlink === 1 && info.size > 0 && info.size < 8192,
    'Unexpected candidate',
  )
  const result = spawnSync(
    '/usr/bin/bwrap',
    [
      '--unshare-all',
      '--die-with-parent',
      '--new-session',
      '--clearenv',
      '--ro-bind',
      '/usr/lib',
      '/usr/lib',
      '--symlink',
      'usr/lib',
      '/lib',
      // Debian ARM64's loader lives under /lib. Only x86-64 needs /lib64.
      ...(process.arch === 'arm64' ? [] : [
        '--ro-bind', '/usr/lib64', '/usr/lib64',
        '--symlink', 'usr/lib64', '/lib64',
      ]),
      '--ro-bind',
      process.execPath,
      '/node',
      '--proc',
      '/proc',
      '--dev',
      '/dev',
      '--tmpfs',
      '/tmp',
      '--ro-bind',
      resolve(file),
      '/sponsors/' + target,
      '--ro-bind',
      resolve('src/data.ts'),
      '/src/data.ts',
      '--ro-bind',
      resolve('tests/divergence.mjs'),
      '/tests/divergence.mjs',
      '/node',
      '--max-old-space-size=64',
      '/tests/divergence.mjs',
    ],
    { timeout: 10000, killSignal: 'SIGKILL', encoding: 'utf8', maxBuffer: 8192 },
  )
  if (result.error) throw result.error
  if (result.status === 0 && result.stdout.trim() === '5 divergence checks passed') return 'pass'
  if (result.stderr.includes("does not provide an export named 'firstDivergence'"))
    return 'missing-export'
  throw new Error('Candidate rejected or sandbox failed: ' + redact(result.stderr.slice(-450)))
}

// The release pin and every invocation must name the same binary.
export const tirionBin = () => resolve(process.env.TIRION_BIN || '.proofshift/bin/tirion')

// Local inference inherits only PATH and receives no credentials.
export function agentEnv(home, model) {
  return {
    HOME: home,
    PATH: process.env.PATH,
    LANG: 'C.UTF-8',
    TIRION_OFFLINE: '1',
    TIRION_HOME: home,
    TIRION_BUILD_PROVIDER_PROFILE: 'ollama',
    TIRION_BUILD_BASE_MODEL: model,
    OLLAMA_NUM_CTX: '16384',
  }
}

// This temporary home contains only a credential reference. Only the selected
// provider key crosses the boundary, never GitHub, Sonar or user settings.
export function cloudEnv(home) {
  const config = join(home,'config')
  mkdirSync(config,{mode:0o700})
  writeFileSync(join(config,'user-settings.toml'),
    '[provider_profiles.google.authentication.primary]\nsource = "environment"\nname = "GEMINI_API_KEY"\n',
    {mode:0o600,flag:'wx'})
  return {
    HOME:home, PATH:process.env.PATH, LANG:'C.UTF-8', TIRION_HOME:home,
    TIRION_BUILD_PROVIDER_PROFILE:hosted.provider, TIRION_BUILD_BASE_MODEL:hosted.name,
    GEMINI_API_KEY:apiKey(),
  }
}

// Use the CLI's own offline auth resolver. This checks the binding only.
export function checkCloudConfig() {
  const home=mkdtempSync(join(tmpdir(),'proofshift-config-'))
  try {
    const auth=spawnSync(tirionBin(),['auth','status',hosted.provider,'--json'],{
      cwd:home,env:{...cloudEnv(home),TIRION_OFFLINE:'1'},encoding:'utf8',timeout:10000,
    })
    assert.equal(auth.status,0)
    const [profile]=JSON.parse(auth.stdout).data.statuses
    assert.equal(profile.provider,hosted.provider)
    assert.equal(profile.env_var,'GEMINI_API_KEY')
    assert.equal(profile.status,'ok')
  } finally {
    rmSync(home,{recursive:true,force:true})
  }
}

export function invoke({ work, home, model, prompt, log, attempt, filename = target, cloud = false }) {
  const bin = tirionBin()
  if (cloud) assert.equal(model,hosted.name)
  const env = cloud ? cloudEnv(home) : agentEnv(home, model)
  const provider = env.TIRION_BUILD_PROVIDER_PROFILE
  const version = spawnSync(bin, ['--version'], { cwd:work, env:agentEnv(home,model), encoding: 'utf8', timeout:10000 })
  if (version.error) throw version.error
  assert.equal(version.status,0)
  log('tirion.started', { provider, attempt, version: version.stdout.trim(), model, stdin: 'closed' })
  const result = spawnSync(
    bin,
    [
      '--cd',
      work,
      '--ephemeral',
      '--mode',
      'build',
      '--access',
      'workspace',
      '--allow-tool',
      'write_file',
      '--allow-tool',
      'read_slice',
      '--allow-tool',
      'apply_patch',
      '--prompt-permission-mode',
      'fail-on-ask',
      ...(cloud ? [] : ['--reasoning-effort','off']),
      '--timeout',
      '210',
      '--max-output-tokens',
      '512',
      '--format',
      'result-json',
      '--prompt',
      prompt,
    ],
    {
      cwd: work,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 230000,
      killSignal: 'SIGKILL',
      encoding: 'utf8',
      maxBuffer: 2 ** 21,
    },
  )
  if (cloud && (result.error || result.status!==0)) {
    const error=new Error('Hosted Tirion edit failed')
    error.code='HOSTED_EDIT_FAILED'
    throw error
  }
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error('Tirion failed: ' + redact(result.stderr.slice(-550)))
  const report = JSON.parse(result.stdout)
  assert.equal(report.outcome.status, 'completed')
  assert.equal(report.exit_code, 0)
  assert.equal(report.provider, provider)
  assert.equal(report.effective_model, model)
  assert.equal(report.approval_bypass, false)
  assert.equal(report.sandbox_degraded, false)
  assert.equal(report.permissions.mode, 'fail-on-ask')
  assert.equal(report.permissions.auto_approved, 0)
  assert.ok(report.tools.successes > 0)
  assert.deepEqual(readdirSync(work), [filename])
  log('tirion.completed', {
    provider, attempt,
    session: report.session_id,
    model: report.effective_model,
    tools: report.tools,
    exit: report.exit_code,
    permissions: report.permissions,
    sandboxDegraded: report.sandbox_degraded,
  })
  return report.session_id
}

export function generate(dir, model, log) {
  // Exclusive intent prevents an ambiguous call from silently being sent again.
  writeFileSync(join(dir, 'edit.intent'), new Date().toISOString(), { flag: 'wx', flush: true })
  const temp = mkdtempSync(join(tmpdir(), 'proofshift-tirion-'))
  const work = join(temp, 'work')
  const home = join(temp, 'home')
  mkdirSync(work, { mode: 0o700 })
  mkdirSync(home, { mode: 0o700 })
  try {
    const candidate = join(work, target)
    for (const [index, prompt] of [request, correction].entries()) {
      const attempt = index + 1
      invoke({ work, home, model, prompt, log, attempt })
      assertPublishable(readFileSync(candidate,'utf8'))
      const status = checkCandidate(candidate)
      const hash = digest(candidate)
      log('candidate.checked', { attempt, status, sha256: hash })
      if (status === 'pass') {
        copyFileSync(candidate, join(dir, target))
        return hash
      }
      copyFileSync(candidate, join(dir, 'rejected.mjs'))
    }
    throw new Error('Tirion correction failed independent validation')
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

if (import.meta.main) {
  safeErrors()
  mkdirSync('.proofshift', { recursive: true, mode: 0o700 })
  const dir = mkdtempSync('.proofshift/tirion-')
  const log = (event, fields) =>
    console.log(JSON.stringify(sanitized({ at: new Date().toISOString(), event, dir, ...fields })))
  const hash = generate(dir, process.env.SPIKE_MODEL || 'gemma4:e2b-it-q4_K_M', log)
  log('pass', { sha256: hash })
}
