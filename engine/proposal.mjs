import { reader } from './files.mjs'
import { safeErrors, sanitized } from './redact.mjs'
import assert from 'node:assert/strict'
import { existsSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { faults } from './simulator.mjs'
import { discover } from './witness.mjs'
import { refundKey as seeded } from '../apps/payments/seed.mjs'

const sha = text => createHash('sha256').update(text).digest('hex')

// One evidence-linked proposal from a finished repair. It is written only
// into that run's directory and is never activated here.
export function propose(dir) {
  const text = reader(dir).text('events.jsonl')
  const lines = text.split('\n')
  const cite = (predicate) => {
    const line = lines.findIndex(l => l && predicate(JSON.parse(l)))
    assert.ok(line >= 0, 'Required evidence is missing')
    return {file:'events.jsonl', line:line + 1, event:JSON.parse(lines[line]).event, sha256:sha(lines[line])}
  }
  const found = cite(e => e.event === 'duplicate.reproduced')
  const passed = cite(e => e.event === 'verification.passed')
  const {priority, explored} = JSON.parse(lines[found.line - 1])
  // Re-measure every ordering on the public seed instead of trusting the log.
  const measured = faults.map(p => ({priority:p, explored:discover(seeded, p).explored}))
  assert.equal(measured.find(m => m.priority === priority).explored, explored, 'Logged cost does not reproduce')
  const best = Math.min(...measured.map(m => m.explored))
  return {
    id:'proposal-' + sha(text).slice(0, 12),
    status:'inactive',
    activated:false,
    title:'Search ' + priority + ' acknowledgements first in refund repairs',
    component:'cartographer.priority',
    from:'chosen by the Cartographer each run from ' + faults.join(', '),
    to:'fixed: ' + [priority, ...faults.filter(f => f !== priority)].join(', '),
    hypothesis:'Starting with ' + priority + ' reaches the first duplicate in ' + explored +
      ' schedules; other orders need ' + [...new Set(measured.filter(m => m.priority !== priority).map(m => m.explored))].join(' or ') + '.',
    evidence:[found, passed],
    measured,
    benefit:explored === best ? 'Up to ' + (Math.max(...measured.map(m => m.explored)) - best) + ' fewer schedule(s) before the first witness' : 'None measured',
    costs:['Removes one model decision per repair', 'Other fault families are searched later'],
    limitations:['Measured on one seeded defect only', 'No holdout set or isolated evaluation', 'A schedule is cheap here, so the saving is small'],
  }
}

export function record(dir) {
  const proposal = sanitized(propose(dir))
  const file = join(dir, 'proposal.json')
  if (existsSync(file)) assert.deepEqual(reader(dir).read('proposal.json'), proposal, 'A different proposal exists')
  else writeFileSync(file, JSON.stringify(proposal, null, 2) + '\n', {flag:'wx',mode:0o600})
  return proposal
}

if (import.meta.main) {
  safeErrors()
  const [dir] = process.argv.slice(2)
  assert.ok(dir, 'Usage: node engine/proposal.mjs RUN_DIRECTORY')
  console.log(JSON.stringify(record(resolve(dir)), null, 2))
}
