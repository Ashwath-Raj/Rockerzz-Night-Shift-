import assert from 'node:assert/strict'
import { lstatSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { join, parse, resolve, sep } from 'node:path'

// Do not follow even an intermediate link. Check each parent before creating
// its child. Private evidence belongs on a local, single-user filesystem.
export function directory(path, create = false) {
  const full = resolve(path)
  let parent = parse(full).root
  for (const part of full.slice(parent.length).split(sep).filter(Boolean)) {
    parent = join(parent,part)
    let stat = lstatSync(parent,{throwIfNoEntry:false})
    if (!stat && create) {
      mkdirSync(parent,{recursive:true,mode:0o700})
      stat = lstatSync(parent)
    }
    assert.ok(stat?.isDirectory(), 'Invalid or linked run directory')
  }
  return full
}

export function recordPath(dir,name) {
  assert.match(name,/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/)
  const path = join(dir,name)
  const stat = lstatSync(path,{throwIfNoEntry:false})
  if (stat) assert.ok(stat.isFile() && stat.nlink === 1,'Refused linked or non-file evidence')
  return path
}

// Unlike store(), reading an interrupted archive never creates directories,
// repairs a missing event or opens a file for writing.
export function reader(path) {
  const dir = directory(path)
  const text = name => readFileSync(recordPath(dir,name),'utf8')
  function has(name) {
    assert.match(name,/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/)
    const stat = lstatSync(join(dir,name),{throwIfNoEntry:false})
    if (!stat) return false
    if (!stat.isDirectory()) recordPath(dir,name)
    return true
  }
  function events() {
    const raw=text('events.jsonl')
    assert.ok(raw.endsWith('\n'),'Incomplete event log')
    return raw.trimEnd().split('\n').map(line=>JSON.parse(line))
  }
  return {dir, has, text, events, names:()=>readdirSync(dir),read:name=>JSON.parse(text(name)),
    child:name=>{assert.match(name,/^campaign-\d+$/);return reader(join(dir,name))}}
}
