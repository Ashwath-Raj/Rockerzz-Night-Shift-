import { appendFileSync, existsSync, readFileSync, writeFileSync, renameSync, mkdirSync, lstatSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'

export function store(dir, observe = () => {}) {
  mkdirSync(dir, { recursive:true, mode:0o700 })
  if (!lstatSync(dir).isDirectory()) throw new Error('Invalid run directory')
  const path = name => join(dir, name)
  const has = name => existsSync(path(name))
  function write(name, data) {
    const file = path(name)
    const temp = file + '.' + randomUUID() + '.tmp'
    writeFileSync(temp, data, {mode:0o600,flag:'wx',flush:true})
    observe('before-rename',name)
    renameSync(temp, file)
    observe('after-rename',name)
  }
  const save = (name, value) => write(name, JSON.stringify(value))
  const read = name => JSON.parse(readFileSync(path(name),'utf8'))
  function events() {
    if (!has('events.jsonl')) return []
    const raw = readFileSync(path('events.jsonl'),'utf8')
    if (!raw.endsWith('\n')) throw new Error('Incomplete event log')
    return raw.slice(0,-1).split('\n').map(line => JSON.parse(line))
  }
  function log(event, fields = {}) {
    const entry = { at:new Date().toISOString(), pid:process.pid, event, ...fields }
    appendFileSync(path('events.jsonl'), JSON.stringify(entry)+'\n',{mode:0o600,flush:true})
    console.log(entry.at, event)
  }
  const child = name => store(path(name),observe)
  return {dir, path, has, save, read, log, events, write, child}
}
