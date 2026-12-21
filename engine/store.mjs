import { appendFileSync, existsSync, readFileSync, writeFileSync, renameSync, mkdirSync, lstatSync, readdirSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'

// Credentials must never reach run files, even inside a forwarded error message.
const secretName = /TOKEN|SECRET|PASSWORD|API_KEY|ACCESS_KEY/
export function redact(text) {
  for (const [name,value] of Object.entries(process.env))
    if (secretName.test(name) && value?.length >= 8) text = text.replaceAll(value,'[redacted]')
  return text
}

export function store(dir, observe = () => {}, closure = join(dir, 'result.json')) {
  mkdirSync(dir, { recursive:true, mode:0o700 })
  if (!lstatSync(dir).isDirectory()) throw new Error('Invalid run directory')
  const path = name => join(dir, name)
  const has = name => existsSync(path(name))
  function writable() {
    if (existsSync(closure)) throw new Error('Run already closed')
  }
  function write(name, data) {
    writable()
    const file = path(name)
    const temp = file + '.' + randomUUID() + '.tmp'
    writeFileSync(temp, typeof data === 'string' ? redact(data) : data, {mode:0o600,flag:'wx',flush:true})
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
    writable()
    const entry = { at:new Date().toISOString(), pid:process.pid, event, ...fields }
    appendFileSync(path('events.jsonl'), redact(JSON.stringify(entry))+'\n',{mode:0o600,flush:true})
    console.log(entry.at, event)
  }
  function child(name) {
    if (!has(name)) writable()
    return store(path(name),observe,closure)
  }
  const names = () => readdirSync(dir)
  return {dir, path, has, names, save, read, log, events, write, child}
}
