import { hosted } from '../sponsors/hosted.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, readlinkSync, realpathSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { batchSize, families, partitions } from './campaign.mjs'
import { byCode, fingerprint } from './identity.mjs'
import { model } from './team.mjs'
import { digest, tirionBin } from '../sponsors/tirion.mjs'
import { repository } from '../sponsors/sonar.mjs'

// Absolute paths, not a PATH lookup. GIT_BIN overrides for hosts that keep git elsewhere.
const gitBin = process.env.GIT_BIN || '/usr/bin/git'
export const git = (...args) => execFileSync(gitBin, args, {encoding:'utf8'}).trim()
const json = file => JSON.parse(readFileSync(file,'utf8'))
const sha = /^[0-9a-f]{40}$/
const gib = 1024 ** 3
export const testFile = 'apps/payments/retry.test.json'
export const acPath = '/sys/class/power_supply/ACAD/online'

export function parseCommand(args) {
  const [mode, kind, number, base] = args
  if (mode === 'resume' && args.length === 2) return {mode,id:kind}
  if (mode === 'smoke' && args.length === 1) return {mode,target:{kind:'smoke'}}
  if (mode === 'qualify' && kind === 'main' && args.length === 2)
    return {mode:'qualification',target:{kind}}
  if (mode === 'qualify' && kind === 'pr' && args.length === 4 && /^[1-9]\d*$/.test(number)
      && Number.isSafeInteger(Number(number)) && sha.test(base))
    return {mode:'qualification',target:{kind,number:Number(number),base}}
  throw new Error('Expected smoke, qualify main, qualify pr NUMBER BASE_SHA, or resume RUN_ID')
}

function checkedTarget(input) {
  const {kind, number, base} = input
  if (kind === 'repair') { assert.deepEqual(input,{kind}); return {kind} }
  const args = kind === 'pr' ? ['qualify','pr',String(number),base] :
    kind === 'main' ? ['qualify','main'] : ['smoke']
  const {target} = parseCommand(args)
  assert.deepEqual(input, target, 'Invalid release target')
  return target
}

export function dependencyDigest(root) {
  const files = []
  const base = realpathSync(root)
  const caches = ['.vite','.vite-temp']
  function walk(folder) {
    for (const entry of readdirSync(join(root,folder), {withFileTypes:true})) {
      if (!folder && caches.includes(entry.name)) continue
      const name = join(folder,entry.name)
      const file = join(root,name)
      if (entry.isDirectory()) walk(name)
      else if (entry.isSymbolicLink()) {
        // The linked bytes must themselves be covered by this same tree walk.
        const target = relative(base,realpathSync(file)).split(sep)[0]
        assert.ok(target && target !== '..' && !caches.includes(target), 'Unpinned dependency link')
        files.push([name,'link',readlinkSync(file)])
      } else {
        assert.ok(entry.isFile())
        files.push([name,'file',digest(file)])
      }
    }
  }
  walk('')
  files.sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0)
  return fingerprint(files)
}

function source() {
  assert.equal(git('rev-parse','--show-prefix'), '')
  assert.equal(git('remote','get-url','origin'), 'https://github.com/' + repository + '.git')
  assert.equal(git('status','--porcelain','--untracked-files=all'), '', 'Clean checkout required')
  const commit = git('rev-parse','HEAD')
  const tree = git('rev-parse','HEAD^{tree}')
  assert.match(commit, sha)
  assert.match(tree, sha)
  const files = git('ls-files','-z').split('\0').slice(0,-1)
  return {repository, commit, tree, files:fingerprint(files.map(f => [f,digest(f)]))}
}

function tools() {
  const packages = json('package-lock.json').packages
  const omega = {}
  for (const name of ['core','memory','sdk']) {
    const path = 'node_modules/@future-agi/omega-' + name
    const version = json(path + '/package.json').version
    assert.match(version, /^\d+\.\d+\.\d+$/)
    assert.equal(version, packages[path].version)
    omega[name] = version
  }
  const binary = tirionBin()
  const version = execFileSync(binary, ['--version'], {encoding:'utf8',timeout:10000}).trim()
  return {omega, tirion:{version, sha256:digest(binary)}}
}

async function modelIdentity() {
  const response = await fetch('http://127.0.0.1:11434/api/tags', {signal:AbortSignal.timeout(10000),redirect:'error'})
  assert.ok(response.ok)
  const matches = (await response.json()).models.filter(m => m.name === model)
  assert.equal(matches.length, 1, 'Missing or ambiguous local model')
  assert.match(matches[0].digest, /^[a-f0-9]{64}$/)
  return {name:model, digest:matches[0].digest}
}

export function profile(smoke) {
  return {
    campaign:{families, batchSize, partitions, width:smoke ? 1 : 6, smokeRounds:2,
      budgets:{shared:3,split:2,boundary:3}, requiredMs:6*3600000, marginMs:60000},
    environment:{node:process.version, platform:process.platform, arch:process.arch,
      power:process.env.PROOFSHIFT_AC_PATH || acPath, minimumBytes:5*gib, launchBytes:(smoke ? 5 : 7)*gib, maxGapMs:30000},
  }
}

function exact(value, fields) {
  assert.deepEqual(Object.keys(value).sort(byCode), fields.split(' ').sort(byCode), 'Invalid manifest fields')
}

function validateManifest(m) {
  exact(m,'schema source target expectedMain lock installed key test model omega tirion campaign environment')
  exact(m.source,'repository commit tree files')
  if (m.schema===2) {
    assert.equal(m.target.kind,'repair')
    assert.deepEqual(m.model,hosted)
  } else {
    assert.equal(m.schema,1)
    exact(m.model,'name digest')
    assert.equal(m.model.name,model)
    assert.match(m.model.digest,/^[a-f0-9]{64}$/)
  }
  exact(m.omega,'core memory sdk')
  exact(m.tirion,'version sha256')
  assert.equal(m.source.repository,repository)
  for (const version of Object.values(m.omega)) assert.match(version,/^\d+\.\d+\.\d+$/)
  assert.match(m.tirion.version,/^tirion [0-9]+(?:\.[0-9]+){2,3}(?:\+[\w.-]+)?$/)
  for (const id of [m.source.commit,m.source.tree,m.expectedMain]) assert.match(id,sha)
  for (const hash of [m.source.files,m.lock,m.installed,m.key,m.test,m.tirion.sha256])
    assert.match(hash,/^[a-f0-9]{64}$/)
  const target = checkedTarget(m.target)
  if (target.kind === 'main') assert.equal(m.expectedMain,m.source.commit)
  if (target.kind === 'pr') {
    assert.equal(m.expectedMain,target.base)
    assert.notEqual(target.base,m.source.commit)
  }
  assert.deepEqual({campaign:m.campaign,environment:m.environment},profile(target.kind === 'smoke'))
}

export async function buildRelease(input, cloud = false) {
  if (cloud) assert.equal(input.kind,'repair')
  const target = checkedTarget(input)
  const smoke = target.kind === 'smoke'
  const revision = source()
  const expectedMain = smoke || target.kind === 'repair' ? git('rev-parse','origin/main') :
    target.kind === 'main' ? revision.commit : target.base
  assert.match(expectedMain, sha)
  const manifest = {
    schema:cloud ? 2 : 1, source:revision, target, expectedMain,
    lock:digest('package-lock.json'), installed:dependencyDigest('node_modules'),
    key:digest('apps/payments/key.mjs'), test:digest(testFile),
    model:cloud ? hosted : await modelIdentity(), ...tools(),
    ...profile(smoke),
  }
  validateManifest(manifest)
  assert.deepEqual(source(), revision)
  return {manifest, digest:fingerprint(manifest)}
}

// Validate the entire shape and every field against a new observation. Never
// accept a self-consistent digest supplied by the checkpoint as authority.
export function assertRelease(saved, current, start, id) {
  exact(saved,'manifest digest')
  exact(start,'id release revision at')
  assert.equal(new Date(start.at).toISOString(),start.at)
  validateManifest(saved.manifest)
  assert.equal(start.id, id)
  assert.equal(start.revision, current.manifest.source.commit)
  assert.equal(start.release, current.digest)
  assert.equal(current.digest, fingerprint(current.manifest))
  assert.deepEqual(saved, current, 'Release mismatch')
  const {kind} = checkedTarget(current.manifest.target)
  if (kind === 'repair') assert.match(id,/^repair-[a-zA-Z0-9]{6}$/)
  else assert.match(id,kind === 'smoke' ? /^smoke-[a-zA-Z0-9]{6}$/ : /^qualification-[a-zA-Z0-9]{6}$/)
}
