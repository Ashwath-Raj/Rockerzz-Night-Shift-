import { appendFileSync, existsSync, readFileSync, writeFileSync, renameSync, readdirSync } from 'node:fs'
import { directory, recordPath } from './files.mjs'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'

import { redact, sanitized } from './redact.mjs'
export { redact }

export function store(dir, observe = () => {}, closure = join(dir, 'result.json')) {
  directory(dir,true)
  const path = name => {
    if (/^campaign-\d+$/.test(name)) {
      const sub = join(dir,name)
      if (existsSync(sub)) directory(sub)
      return sub
    }
    return recordPath(dir,name)
  }
  const has = name => existsSync(path(name))
  function writable() {
    if (existsSync(closure)) throw new Error('Run already closed')
  }
  function write(name, data, structured = false) {
    writable()
    const file = path(name)
    const temp = file + '.' + randomUUID() + '.tmp'
    writeFileSync(temp, structured ? JSON.stringify(sanitized(data)) : redact(String(data)), {mode:0o600,flag:'wx',flush:true})
    observe('before-rename',name)
    renameSync(temp, file)
    observe('after-rename',name)
  }
  const save = (name, value) => write(name, value, true)
  const read = name => JSON.parse(readFileSync(path(name),'utf8'))
  function events() {
    if (!has('events.jsonl')) return []
    const raw = readFileSync(path('events.jsonl'),'utf8')
    if (!raw.endsWith('\n')) throw new Error('Incomplete event log')
    return raw.slice(0,-1).split('\n').map(line => JSON.parse(line))
  }
  function log(event, fields = {}) {
    writable()
    const entry = { at:new Date().toISOString(), pid:process.pid, event, ...fields }
    appendFileSync(path('events.jsonl'), JSON.stringify(sanitized(entry))+'\n',{mode:0o600,flush:true})
    console.log(entry.at, redact(event))
  }
  function child(name) {
    if (!has(name)) writable()
    return store(path(name),observe,closure)
  }
  const names = () => readdirSync(dir)
  return {dir, path, has, names, save, read, log, events, write, child}
}
