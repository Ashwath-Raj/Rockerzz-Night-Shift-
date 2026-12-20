import { appendFileSync, existsSync, readFileSync, writeFileSync, renameSync, mkdirSync, lstatSync } from 'node:fs'
import { join } from 'node:path'

export function store(dir) {
  mkdirSync(dir, { recursive:true, mode:0o700 })
  if (!lstatSync(dir).isDirectory()) throw new Error('Invalid run directory')
  const path = name => join(dir, name)
  const has = name => existsSync(path(name))
  function save(name, value) {
    const file = path(name)
    writeFileSync(file + '.tmp', JSON.stringify(value), {mode:0o600,flush:true})
    renameSync(file + '.tmp', file)
  }
  const read = name => JSON.parse(readFileSync(path(name),'utf8'))
  function log(event, fields = {}) {
    const entry = { at:new Date().toISOString(), pid:process.pid, event, ...fields }
    appendFileSync(path('events.jsonl'), JSON.stringify(entry)+'\n',{mode:0o600,flush:true})
    console.log(entry.at, event)
  }
  return {dir, path, has, save, read, log}
}
