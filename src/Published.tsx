import { useState } from 'react'
import { ArrowUpRight, CheckCircle2 } from 'lucide-react'
import result from '../runs/qualification/qualification-GwFlah/result.json'
import events from '../runs/qualification/qualification-GwFlah/events.jsonl?raw'
import { Empty, Title } from './ui'

const repo = 'https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-'
const source = repo + '/blob/719d96da647b99a6e063ad113b3c7ca5bfb8f31a/runs/qualification/' + result.id
const names = {
  shared: 'IDs shared across orders',
  split: 'Partial refunds',
  boundary: 'Ambiguous identifiers',
}
type Family = keyof typeof names
type Campaign = { event: string; id: number; at: string; family: Family; histories: number; line: number }
const rows: Campaign[] = events.trim().split('\n')
  .map((line, i) => ({ ...JSON.parse(line), line: i + 1 }))
  .filter(row => row.event === 'campaign.completed')
const groups = (Object.keys(names) as Family[]).map(family => {
  const campaigns = rows.filter(row => row.family === family)
  return { family, rounds: campaigns.length, total: campaigns.reduce((n, row) => n + row.histories, 0) }
})
const count = (n: number) => n.toLocaleString('en-US')
const duration = new Date(result.elapsedMs).toISOString().slice(11, 19)

export function Published() {
  const [index, select] = useState(rows.length - 1)
  if (!result.qualified || result.status !== 'window-complete' || rows.length !== result.rounds ||
      groups.reduce((n, group) => n + group.total, 0) !== result.checked ||
      rows.some((row, i) => row.id !== i)) {
    return <Empty>Published totals disagree. Check the original run log.</Empty>
  }
  const row = rows[index]
  return (
    <>
      <Title
        subtitle={<>22 Dec 2026 · Published run · {result.id}</>}
        action={<a className="btn" href="#runs">Local run evidence</a>}
      >Moth report</Title>
      <section className="panel published">
        <div className="bar">
          <h2><CheckCircle2 /> Six-hour qualification complete</h2>
          <a href={source + '/result.json'}>Result on {result.revision.slice(0, 7)} <ArrowUpRight /></a>
        </div>
        <div className="coverage">
          <div>
            <strong className="total">{count(result.checked)}</strong>
            simulated refund histories
            <p>{result.rounds} Omega campaigns in {duration}. The crew checked the repaired refund key without writing code.</p>
          </div>
          <div>
            {groups.map(({ family, rounds, total }) => (
              <div className="profile-count" key={family}>
                <span>{names[family]} · {rounds} campaigns</span>
                <strong>{count(total)}</strong>
                <span className="coverage-bar" aria-hidden="true">
                  <span style={{ width: (100 * total / result.checked) + '%' }} />
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="scrub">
          <label htmlFor="campaign">Campaign {index + 1} of {rows.length}</label>
          <input id="campaign" type="range" min={1} max={rows.length} value={index + 1}
            onChange={e => select(Number(e.target.value) - 1)} />
          <a href={source + '/events.jsonl#L' + row.line}>Log line {row.line} <ArrowUpRight /></a>
          <output htmlFor="campaign">
            {row.at.slice(11, 19)} UTC · {names[row.family]} · {count(row.histories)} histories
          </output>
        </div>
      </section>
      <section className="panel report">
        <article>
          <h2>What went wrong</h2>
          <div>
            <p>A retry received a new delivery ID and paid the same refund twice. Using the order and entitlement together blocks the duplicate and keeps the second legitimate refund.</p>
            <a href={repo + '/blob/' + result.revision + '/apps/payments/key.mjs'}>Inspect the repair <ArrowUpRight /></a>
          </div>
        </article>
        <article>
          <h2>Separate recovery drill</h2>
          <div>
            <p>Omega resumed verification after a worker was killed. Both Tirion edits survived, and the new worker checked 107,328 more histories.</p>
            <a href={repo + '/tree/' + result.revision + '/runs/milestone'}>Review the checkpoint and edit records <ArrowUpRight /></a>
          </div>
        </article>
        <article>
          <h2>Review before release</h2>
          <div>
            <p>Keep the original revision with this log. Check each new repair against its own tests and SonarQube analysis before merging. Full campaign checkpoints stay private.</p>
            <a href={source + '/terminal.log'}>Terminal log</a> · <a href="#report?example=1">View fixture example</a>
          </div>
        </article>
      </section>
    </>
  )
}
