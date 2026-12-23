import { useState } from 'react'
import { ArrowRight, ChevronRight, CirclePause, GitCommitHorizontal, Search } from 'lucide-react'
import {
  shift,
  campaigns,
  operations,
  recovery,
  proposal,
  files,
  checks,
  firstDifference,
  money,
} from './data'
import { DataState, Empty, StatusText, Title } from './ui'
import { exampleHref, setQuery, useRoute } from './routing'

export function Overview() {
  const { query } = useRoute()
  const sort = query.get('sort') === 'desc'
  const filter = query.get('filter')
  const selected = campaigns.find((c) => c.id === query.get('campaign')) || campaigns[0]
  const rows = campaigns.filter((c) => !filter || filter === c.status)
  if (sort) rows.reverse()
  return (
    <>
      <Title
        subtitle={
          <>
            {shift.id} · {shift.date} · Pinned release {shift.release}
          </>
        }
        action={
          <a href={exampleHref('#report?example=1')} className="btn">
            Moth report <ArrowRight />
          </a>
        }
      >
        Shift overview
      </Title>
      <div className="panel stats">
        {[
          ['Admitted campaigns', campaigns.length],
          [
            'Active / waiting',
            campaigns.filter((c) => c.status === 'Running').length +
              ' / ' +
              campaigns.filter((c) => c.status === 'Waiting').length,
          ],
          ['Latest checkpoint', shift.checkpoint],
          ['Replay budget left', shift.budget - shift.consumed + ' of ' + shift.budget + ' batches'],
        ].map(([name, value]) => (
          <div key={name}>
            <small>{name}</small>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="panel">
        <div className="bar">
          <h2>Campaigns</h2>
          <select
            aria-label="Campaign status"
            value={filter || ''}
            onChange={(e) => setQuery({ filter: e.target.value })}
          >
            <option value="">All states</option>
            <option>Running</option>
            <option>Waiting</option>
          </select>
        </div>
        <div className="table-scroll">
          <table className="campaigns">
            <thead>
              <tr>
                <th aria-sort={sort ? 'descending' : 'ascending'}>
                  <button onClick={() => setQuery({ sort: sort ? undefined : 'desc' })}>
                    ID {sort ? '↓' : '↑'}
                  </button>
                </th>
                <th>Campaign</th>
                <th>Owner</th>
                <th>State</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr
                  className={c === selected ? 'selected' : ''}
                  key={c.id}
                  onClick={() => setQuery({ campaign: c.id })}
                >
                  <td>{c.id}</td>
                  <td>
                    <button aria-pressed={c === selected}>{c.name}</button>
                    <small className="compact">{c.owner}</small>
                  </td>
                  <td>{c.owner}</td>
                  <td>
                    <StatusText status={c.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.includes(selected) && (
          <div className="notice">
            {selected.name} ·{' '}
            {selected.status === 'Running' ? (
              <a href={exampleHref('#incident')}>
                Investigate {shift.incident} <ArrowRight />
              </a>
            ) : (
              'Waiting for the current replay batch to finish.'
            )}
          </div>
        )}
      </div>
      <div className="columns">
        <section className="panel pad">
          <h2>Agent responsibilities</h2>
          {['Cartographer', 'Investigator', 'Repair', 'Verifier'].map((role) => {
            const op = operations.findLast(
              (o) => o.role === role && o.status !== 'Skipped' && o.status !== 'Waiting',
            )!
            return (
              <a className="record" href={exampleHref('execution?op=' + op.id)} key={role}>
                <div>
                  {role}
                  <small>{op.title}</small>
                </div>
                <StatusText status={op.status} />
              </a>
            )
          })}
        </section>
        <section className="panel pad">
          <h2>Shift notes</h2>
          <h3>Latest event · {recovery.at(-1)!.time} UTC</h3>
          <a href={exampleHref('#recovery?checkpoint=4')}>Comparison resumed after interruption</a>
          <h3>Needs attention</h3>
          <a href={exampleHref('#verification')}>Cloud evidence missing for {shift.candidate}</a>
          <h3>Proposed change</h3>
          <a href={exampleHref('#evolution')}>{proposal.title}</a>
        </section>
      </div>
    </>
  )
}

function Diff({ lines }: { lines: string[] }) {
  return (
    <pre className="diff">
      {lines.map((line, i) => (
        <span key={i} className={line.startsWith('+') ? 'added' : line.startsWith('-') ? 'deleted' : ''}>
          {line}
        </span>
      ))}
    </pre>
  )
}

export function Verification() {
  const { query } = useRoute()
  const file = Number(query.get('file') || 0)
  const [search, filter] = useState('')
  const shown = files.filter((f) => f.path.toLowerCase().includes(search.toLowerCase()))
  if (!files[file]) return <DataState state="unknown" />
  const active = shown.includes(files[file]) ? files[file] : shown[0]
  return (
    <>
      <Title
        subtitle={
          <>
            <span>
              <GitCommitHorizontal />
              {shift.base} → {shift.candidate}
            </span>
            Illustrative patch
          </>
        }
        action={
          <a
            className="btn"
            href={
              exampleHref('incident' + (query.get('replay') ? '?' + query.get('replay') : ''))
            }
          >
            Open replay <ArrowRight />
          </a>
        }
      >
        Repair &amp; verification
      </Title>
      <div className="banner">
        <CirclePause />
        Review held · Independent checks and a matching cloud verdict are missing.
      </div>
      <section className="panel">
        <div className="bar">
          <h2>
            Changed files <span className="number">{files.length}</span>
          </h2>
          <label className="field">
            <Search />
            <input
              aria-label="Filter files"
              placeholder="Filter files…"
              type="search"
              value={search}
              onChange={(e) => filter(e.target.value)}
            />
          </label>
        </div>
        <div className="file-layout">
          <div>
            {shown.map((f) => (
              <button
                className="file"
                aria-pressed={f === active}
                key={f.path}
                onClick={() => setQuery({ file: String(files.indexOf(f)) })}
              >
                {f.path}
              </button>
            ))}
          </div>
          {active ? <Diff lines={active.lines} /> : <Empty>No matching files</Empty>}
        </div>
      </section>
      <section className="panel">
        <div className="bar">
          <h2>Verification evidence</h2>
          <span>Demo expectations</span>
        </div>
        {checks.map(([name, result, detail], i) => (
          <details key={name} open={i === checks.length - 1}>
            <summary>
              <ChevronRight />
              {name}
              <span>{result}</span>
            </summary>
            <div className="detail">
              {detail}{' '}
              {i < 2 ? (
                <a href={exampleHref('incident' + (i ? '?trace=reduced' : ''))}>Inspect trace</a>
              ) : i === 2 ? (
                <a href={exampleHref('#execution?op=OP-04')}>Inspect rejection</a>
              ) : null}
              {i === checks.length - 1 && (
                <dl>
                  <dt>Candidate</dt>
                  <dd>{shift.candidate}</dd>
                  <dt>Analysis ID</dt>
                  <dd>Unavailable</dd>
                  <dt>Analyzed SHA</dt>
                  <dd>Unavailable</dd>
                  <dt>Quality gate</dt>
                  <dd>Unknown</dd>
                </dl>
              )}
            </div>
          </details>
        ))}
      </section>
    </>
  )
}

export function Recovery() {
  const { query } = useRoute()
  const index = Number(query.get('checkpoint') ?? 2)
  const step = recovery[index]
  if (!step) return <DataState state="unknown" />
  return (
    <>
      <Title
        subtitle={
          <>
            Recovery rehearsal · {shift.id} · {shift.checkpoint}
          </>
        }
      >
        Recovery inspection
      </Title>
      <div className="columns">
        <section className="panel">
          <div className="bar">
            <h2>Checkpoint timeline</h2>UTC
          </div>
          {recovery.map((item, i) => (
            <button
              key={item.time}
              className="record"
              aria-pressed={index === i}
              onClick={() => setQuery({ checkpoint: String(i) })}
            >
              <time>{item.time}</time>
              <span>{item.title}</span>
              <small>Gen {item.generation}</small>
            </button>
          ))}
        </section>
        <section className="panel pad">
          <h2>{step.title}</h2>
          <p>{step.detail}</p>
          <dl>
            <dt>Generation</dt>
            <dd>{step.generation}</dd>
            <dt>Record</dt>
            <dd>{step.record}</dd>
            <dt>{index > 1 ? 'Reused candidate' : 'Saved candidate'}</dt>
            <dd>
              <a href={exampleHref('#verification')}>{shift.candidate}</a>
            </dd>
            <dt>Witness</dt>
            <dd>
              <a href={exampleHref('#incident?trace=reduced')}>W-014</a>
            </dd>
            <dt>Outcome</dt>
            <dd>{index === 4 ? 'Awaiting verdict' : 'Incomplete'}</dd>
          </dl>
        </section>
      </div>
      <section className="panel pad">
        <h2>Completed before interruption</h2>
        {operations
          .filter((o) => o.status === 'Completed')
          .map((o) => (
            <a className="record" key={o.id} href={exampleHref('execution?op=' + o.id)}>
              <code>{o.id}</code>
              {o.title}
              <code>{o.output}</code>
            </a>
          ))}
        <h3>In flight at interruption</h3>
        <a href={exampleHref('#execution?op=OP-06')}>OP-06 · Compare ledgers</a>
      </section>
    </>
  )
}

export function Report() {
  const items = [
    [
      'Incident',
      'Refund A posted twice after acknowledgement loss. The difference at redelivery is ' +
        money(firstDifference.original - firstDifference.candidate) +
        '.',
      'EV-06 · Compare effects',
      'incident?event=EV-06&tab=Effects',
    ],
    [
      'Proposed repair',
      'The candidate changes the key from delivery ID to order and entitlement.',
      'Inspect the diff',
      'verification',
    ],
    [
      'Unresolved',
      'The independent comparison resumed after an interruption. Its verdict is pending.',
      'Checkpoint ' + shift.checkpoint,
      'recovery?checkpoint=4',
    ],
    [
      'Evidence gap',
      'There is no matching SonarQube Cloud analysis. Review remains held.',
      'Inspect checks',
      'verification',
    ],
    [
      'Developer review',
      'Confirm that the legitimate second refund still posts.',
      'EV-08 · Final balances',
      'incident?event=EV-08&tab=Effects',
    ],
    ['Operating proposal', proposal.title + '. The change is inactive.', proposal.id, 'evolution'],
  ]
  return (
    <>
      <Title
        subtitle={
          <>
            Morning handover · {shift.id} · {shift.date}
          </>
        }
      >
        Moth report
      </Title>
      <section className="panel report">
        {items.map(([heading, copy, label, path]) => (
          <article key={heading}>
            <h2>{heading}</h2>
            <div>
              <p>{copy}</p>
              <a href={exampleHref(path)}>
                {label} <ArrowRight />
              </a>
            </div>
          </article>
        ))}
      </section>
    </>
  )
}

export function Evolution() {
  const [decision, decide] = useState('')
  const [draft, choose] = useState('')
  return (
    <>
      <Title subtitle={<>{proposal.id} · Operating proposal · Inactive</>}>{proposal.title}</Title>
      <div className="columns">
        <section className="panel pad">
          <h2>Proposed policy</h2>
          <p>{proposal.reason}</p>
          <a href={exampleHref('#incident?event=EV-06')}>Evidence · {firstDifference.id}</a>
          <dl>
            <dt>Parent release</dt>
            <dd>{proposal.parent}</dd>
            <dt>Candidate</dt>
            <dd>{proposal.candidate}</dd>
          </dl>
          <Diff lines={proposal.diff} />
        </section>
        <section className="panel pad">
          <h2>Comparison</h2>
          <dl>
            <dt>Baseline</dt>
            <dd>Normal delivery first</dd>
            <dt>Candidate</dt>
            <dd>Lost acknowledgement first</dd>
            <dt>Wins / losses / ties</dt>
            <dd>Unmeasured</dd>
            <dt>Resource impact</dt>
            <dd>Unknown</dd>
          </dl>
          <p>
            Moving retries earlier may delay other checks. No isolated comparison exists. The proposal is
            ineligible for activation.
          </p>
        </section>
      </div>
      <section className="panel pad">
        <h2>Developer review</h2>
        <p>
          Approval pending. Rehearse a decision locally. This preview resets when you leave and cannot
          change a release.
        </p>
        <div className="choices">
          {['Request revision', 'Reject', 'Recommend evaluation'].map((label) => (
            <button
              key={label}
              className="btn"
              aria-pressed={draft === label}
              onClick={() => choose(label)}
            >
              {label}
            </button>
          ))}
        </div>
        {draft && (
          <div className="choices">
            <button
              className="btn primary"
              onClick={() => {
                decide(draft)
                choose('')
              }}
            >
              Confirm local choice
            </button>
            <button className="btn" onClick={() => choose('')}>
              Cancel
            </button>
          </div>
        )}
        <p role="status">{decision && 'Local choice · ' + decision + ' · Release unchanged'}</p>
      </section>
    </>
  )
}
