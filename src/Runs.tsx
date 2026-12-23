import { Published } from './Published'
import { useEffect, useState } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Empty, Title } from './ui'
import { exampleHref, setQuery, useRoute } from './routing'

type Scalar = string | number | boolean | null
type Event = { at: string | null; line?: number; event: string; pid?: number; detail: Record<string, Scalar> }
type Run = {
  id: string
  kind: string
  integrity: string
  moth?: { label: string; value: string; reference: string }[]
  preflight?: { main?: Record<string, Scalar>; candidate?: Record<string, Scalar> }
  state: string
  last?: string | null
  recovered?: boolean
  start?: { at?: string; release?: string; revision?: string }
  progress?: { rounds?: number; checked?: number; cursor?: Record<string, number>; next?: string }
  result?: Record<string, Scalar>
  main?: Record<string, Scalar>
  gates?: { main?: Record<string, Scalar>; candidate?: Record<string, Scalar> }
  campaigns?: number
  task?: { owner?: string; scope?: string[]; maxAttempts?: number; createdAt?: string }
  edits?: Record<string, Record<string, Scalar> | undefined>
  verified?: { hashes?: string[] }
  next?: string[] | null
  graph?: { id: string; owner: string | null; state: string }[]
  diffs?: { file: string; before: string; after: string }[]
  ledger?: { approved: number; steps: { event: string; before: number | null; after: number | null; duplicate: boolean }[] }
  proposal?: {
    title: string
    activated: boolean
    from: string
    to: string
    hypothesis: string
    evidence: { file: string; line: number; event: string; sha256: string }[]
    measured: { priority: string; explored: number }[]
    benefit: string
    costs: string[]
    limitations: string[]
  }
  timeline?: Event[]
}
type Load<T> = { state: 'loading' | 'ready' | 'error' | 'missing'; data?: T }

export function useJson<T>(url: string | null, version: number): Load<T> {
  const [load, setLoad] = useState<Load<T>>({ state: 'loading' })
  useEffect(() => {
    if (!url) return
    let live = true
    setLoad(previous => ({ state: 'loading', data: previous.data }))
    fetch(url, { cache: 'no-store' })
      .then(async (r) => {
        if (!live) return
        if (r.status === 404) return setLoad({ state: 'missing' })
        if (!r.ok || !r.headers.get('content-type')?.includes('json')) throw new Error()
        const data = await r.json()
        if (live) setLoad({ state: 'ready', data })
      })
      .catch(() => live && setLoad({ state: 'error' }))
    return () => {
      live = false
    }
  }, [url, version])
  return load
}

const label: Record<string, string> = {
  closed: 'Closed',
  active: 'Active',
  interrupted: 'No activity · interrupted or stopped',
  stopped: 'Operator stop',
  empty: 'No events',
  unreadable: 'Unreadable evidence',
}
const short = (s?: Scalar) => (typeof s === 'string' && /^[0-9a-f]{40,64}$/.test(s) ? s.slice(0, 10) : s)
const fmt = (n?: Scalar) => (typeof n === 'number' ? n.toLocaleString('en-US') : (n ?? '—'))

function Fields({ rows }: { rows: [string, Scalar | undefined][] }) {
  return (
    <dl className="fields">
      {rows.map(([k, v], i) => (
        <div key={k + i}>
          <dt>{k}</dt>
          <dd>{v === undefined || v === null ? '—' : String(short(v))}</dd>
        </div>
      ))}
    </dl>
  )
}

export type RunSection = 'overview' | 'execution' | 'incident' | 'verification' | 'recovery'
const sectionLabels: Record<RunSection, string> = {
  overview: 'Shift overview', execution: 'Execution', incident: 'Investigations',
  verification: 'Repair and verification', recovery: 'Recovery history',
}
type Check = [string, string, string]
function checks(run: Run): Check[] {
  const ok = run.integrity === 'verified'
  const verdict = ok ? 'verified' : run.integrity || 'unavailable'
  if (run.kind !== 'repair') {
    const gate = (name: string, row?: Record<string, Scalar>, early?: Record<string, Scalar>): Check =>
      [name, !row ? 'pending' : verdict, row ? 'Final record · ' + short(row.sha ?? row.head) :
        early ? 'Preflight only · ' + short(early.sha ?? early.head) : 'No final record']
    return [
      gate('Main quality gate', run.gates?.main, run.preflight?.main),
      gate('Candidate quality gate', run.gates?.candidate, run.preflight?.candidate),
      ['Qualified window', verdict, ok ? 'Reconciled at recorded revision' : 'No validated qualification'],
    ]
  }
  const edit = (name: string, item?: Record<string, Scalar>): Check =>
    [name, item ? verdict : 'pending', item ? 'Recorded digest ' + short(item.hash) : 'No receipt']
  return [
    edit('Tirion key edit bound', run.edits?.key),
    edit('Tirion regression edit bound', run.edits?.test),
    ['Independent verification', verdict, ok ? 'Replayed and matched both edits' : 'Requires complete run evidence'],
    ['Local verdict', verdict, ok ? 'Local scope only' : 'No verified local pass'],
    ['SonarQube', 'pending', 'No linked candidate analysis'],
    ['Human review', 'pending', 'No attributable decision'],
  ]
}
const checkClass = (state: string) => state === 'verified' ? 'completed' : state === 'failed' ? 'failed' : 'held'

function Detail({ id, version, section }: { id: string; version: number; section?: RunSection }) {
  const load = useJson<Run>('/api/evidence/runs/' + encodeURIComponent(id), version)
  if (load.state === 'loading') return <Empty>Loading {id}…</Empty>
  if (load.state !== 'ready' || !load.data || load.data.id !== id)
    return <Empty>{load.state === 'missing' ? 'This run could not be found.' : 'Unable to read this run.'}</Empty>
  const run = load.data
  const r = run.result ?? {}
  const timeline = (run.timeline ?? []).filter(event => section !== 'recovery' ||
    /resume|recovery|checkpoint|interrupt|worker.exit/.test(event.event))
  const show = (name: RunSection) => !section || section === name
  return (
    <div className="panel">
      <div className="bar">
        <h2>{run.id}</h2>
        <a className="btn" href={'#report?run=' + encodeURIComponent(run.id)}>Open Moth report</a>
        {section && <a className="btn" href={'#runs?run=' + encodeURIComponent(run.id)}>All run evidence</a>}
        <span className="status held">
          {label[run.state] ?? run.state}
        </span>
      </div>
      {run.kind === 'repair' ? (
        <Fields
          rows={[
            ['Revision', run.start?.revision ?? 'unavailable'],
            ['Release', run.start?.release ?? 'unavailable'],
            ['Owner', run.task?.owner],
            ['Scope', run.task?.scope?.join(', ')],
            ['Next Omega step', run.next?.join(', ') || (run.result ? 'none' : undefined)],
            ['Key edit', run.edits?.key ? short(run.edits.key.hash) + ' · attempt ' + run.edits.key.attempt : undefined],
            ['Regression edit', run.edits?.test ? short(run.edits.test.hash) + ' · ' + run.edits.test.cents + ' cents' : undefined],
            ['Tirion session', run.edits?.key?.session],
            ['Local evidence', run.integrity],
            ['Candidate gate', 'No linked decision'],
            ['Resumed after restart', run.recovered ? 'yes' : 'no'],
          ]}
        />
      ) : (
        <Fields
          rows={[
            ['Evidence', run.integrity],
            ['Qualified', run.integrity === 'verified' ? 'yes' : 'unverified'],
            ['Resumed', run.recovered ? 'yes' : 'no'],
            ['Revision', run.start?.revision],
            ['Release', run.start?.release],
            ['Rounds', fmt(run.progress?.rounds ?? r.rounds)],
            ['Histories checked', fmt(run.progress?.checked ?? r.checked)],
            ['Interval (s)', typeof r.elapsedMs === 'number' ? fmt(Math.floor(r.elapsedMs / 1000)) : undefined],
            ['Final main record', run.gates?.main?.sha],
            ['Final candidate record', run.gates?.candidate?.head],
            ...Object.entries(run.progress?.cursor ?? {}).map(([k, v]) => [k + ' partitions', v] as [string, Scalar]),
          ]}
        />
      )}
      {show('verification') && <>
      <h3>Checks</h3>
      {run.main && <Fields rows={[
        ['Starting main SonarQube decision', run.main.decision],
        ['Analysed source revision', run.main.sha],
        ['Observed at (UTC)', run.main.observedAt],
      ]} />}
      <div className="table-scroll">
        <table className="checks">
          <thead>
            <tr>
              <th>Check</th>
              <th>State</th>
              <th>Evidence</th>
            </tr>
          </thead>
          <tbody>
            {checks(run).map(([name, state, evidence]) => (
              <tr key={name}>
                <td>{name}</td>
                <td>
                  <span className={'status ' + checkClass(state)}>{state}</span>
                </td>
                <td>{evidence}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </>}
      {(show('execution') || show('recovery')) && !run.graph?.length && <p>No Omega checkpoint graph was saved.</p>}
      {(show('execution') || show('recovery')) && !!run.graph?.length && (
        <>
          <h3>Recorded Omega steps</h3>
          <ol className="steps">
            {run.graph.map((s) => (
              <li key={s.id} data-state={s.state}>
                <strong>{s.id}</strong>
                <span>{s.owner ?? 'pending'}</span>
                <span>{s.state === 'done' ? 'Recorded' : 'Next'}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      {show('verification') && run.diffs?.map((d) => (
        <section key={d.file} className="candidate">
          <h3>Candidate · {d.file}</h3>
          <div className="code-pair">
            <figure>
              <figcaption>Before{d.before ? ' · seed' : ' · new file'}</figcaption>
              <pre>{d.before || '(empty)'}</pre>
            </figure>
            <figure>
              <figcaption>After · accepted Tirion bytes</figcaption>
              <pre>{d.after}</pre>
            </figure>
          </div>
        </section>
      ))}
      {show('incident') && !run.ledger && <p>No verified incident ledger is available for this run.</p>}
      {show('incident') && run.ledger && (
        <details>
          <summary>Verified refund ledger</summary>
          <p>Replay of this run’s saved witness. Approved refunds totaled {fmt(run.ledger.approved)} cents.</p>
          <div className="table-scroll events">
            <table>
              <thead><tr><th>Step</th><th>Event</th><th>Seed (cents)</th><th>Repair (cents)</th></tr></thead>
              <tbody>
                {run.ledger.steps.map((row, index) => (
                  <tr key={index}>
                    <td>{index + 1}</td>
                    <td>{row.event}{row.duplicate ? ' · Duplicate refund' : ''}</td>
                    <td>{fmt(row.before)}</td>
                    <td>{fmt(row.after)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {show('incident') && run.proposal && (
        <>
          <h3>Improvement proposal · {run.proposal.activated ? 'Active' : 'Inactive'}</h3>
          <Fields
            rows={[
              ['Proposal', run.proposal.title],
              ['Hypothesis', run.proposal.hypothesis],
              ['Now', run.proposal.from],
              ['Proposed', run.proposal.to],
              ['Measured', run.proposal.measured.map((m) => m.priority + ' first: ' + m.explored).join(' · ')],
              ['Benefit', run.proposal.benefit],
              ['Costs', run.proposal.costs.join('. ')],
              ['Limits', run.proposal.limitations.join('. ')],
              ...run.proposal.evidence.map((e): [string, Scalar] => [
                'Evidence',
                e.file + ':' + e.line + ' ' + e.event + ' · ' + e.sha256.slice(0, 10),
              ]),
              ['Effect', 'Review only. Nothing here changes a release, branch or policy.'],
            ]}
          />
        </>
      )}
      {(show('execution') || show('recovery') || show('incident')) && <>
      <h3>{section === 'recovery' ? 'Recorded checkpoint and recovery events' : 'Event log'} · {timeline.length} records</h3>
      {!timeline.length && <p>No matching events were saved.</p>}
      <div className="table-scroll events">
        <table>
          <thead>
            <tr>
              <th>Time (UTC)</th>
              <th>Event</th>
              <th>Detail</th>
            </tr>
          </thead>
          <tbody>
            {[...timeline].reverse().map((e, i) => (
              <tr key={i}>
                <td>{e.at?.slice(11, 19) ?? '—'}</td>
                <td>{e.event}{e.line ? <small> · events.jsonl#L{e.line}</small> : null}</td>
                <td className="detail">
                  {Object.entries(e.detail)
                    .map(([k, v]) => k + '=' + short(v))
                    .join(' · ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </>}
    </div>
  )
}

export function Runs({ section }: { section?: RunSection } = {}) {
  const { query } = useRoute()
  const [version, setVersion] = useState(0)
  const list = useJson<{ runs: Run[] }>('/api/evidence/runs', version)
  const selected = query.get('run')
  const rows = list.data?.runs ?? []
  const visibleRuns = section === 'incident' ? rows.filter(run => run.kind === 'repair') : rows
  return (
    <>
      <Title
        subtitle="Saved records · read only · from runs/local and .proofshift/repairs on this machine"
        action={
          <button className="btn" onClick={() => setVersion(version + 1)}>
            <RefreshCw /> Refresh
          </button>
        }
      >
        {section ? sectionLabels[section] : 'Run evidence'}
      </Title>
      {!selected && <a className="btn" href="#report">Published qualification · 22 Dec · Moth report</a>}
      {section === 'overview' && <a className="btn" href={exampleHref('overview')}>Open example replay</a>}
      {section === 'execution' && <a className="btn" href="#workers">Worker rehearsals</a>}
      {section === 'incident' && <a className="btn" href="#payments">Stripe sandbox ledger</a>}
      {section === 'overview' && list.state === 'ready' && <Fields rows={[
        ['Saved campaigns', rows.filter(run => run.kind !== 'repair').length],
        ['Saved repairs', rows.filter(run => run.kind === 'repair').length],
        ['Runs with recent activity', rows.filter(run => run.state === 'active').length],
        ['Verified closed runs', rows.filter(run => run.integrity === 'verified').length],
      ]} />}
      {list.state === 'loading' && <Empty>Loading runs…</Empty>}
      {(list.state === 'error' || list.state === 'missing') && (
        <Empty>
          <AlertTriangle />
          <h2>Live evidence needs the local dev or preview server.</h2>
          <p>Run npm run dev or npm run preview from the repository. The demo pages still work.</p>
        </Empty>
      )}
      {list.state === 'ready' && !visibleRuns.length && (
        <Empty>
          <h2>{section === 'incident' ? 'No saved repair investigations.' : 'No local campaigns or repairs yet.'}</h2>
          <p>The published report is available above. Recording rehearsals stay in .proofshift/recordings.</p>
        </Empty>
      )}
      {list.state === 'ready' && !!visibleRuns.length && (
        <>
          <div className="panel">
            <div className="table-scroll">
              <table className="campaigns runs">
                <thead>
                  <tr>
                    <th>Run</th>
                    <th>State</th>
                    <th>Result</th>
                    <th>Histories</th>
                    <th>Last event</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRuns.map((run) => (
                    <tr key={run.id} aria-selected={run.id === selected}>
                      <td>
                        <button onClick={() => setQuery({ run: run.id })}>{run.id}</button>
                      </td>
                      <td>{label[run.state] ?? run.state}</td>
                      <td>{run.integrity ?? 'unavailable'}</td>
                      <td>{fmt(run.progress?.checked)}</td>
                      <td>{run.last?.replace('T', ' ').slice(0, 19) ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {!selected && section && <p>Select a saved run to inspect its recorded evidence.</p>}
        </>
      )}
      {list.state === 'ready' && selected && <Detail key={selected} id={selected} version={version} section={section} />}
    </>
  )
}

export function Handover() {
  const { query } = useRoute()
  const id = query.get('run')
  const { data, state } = useJson<Run>(id ? '/api/evidence/runs/' + encodeURIComponent(id) : null, 0)
  if (!id) return <Published />
  return (
    <>
      <Title subtitle="Saved local records · bounded refund simulation · read only"
        action={<a className="btn" href={'#runs?run=' + encodeURIComponent(id)}>Run evidence</a>}>
        Moth report
      </Title>
      {state === 'loading' ? <Empty>Loading handover…</Empty> :
        state !== 'ready' || data?.id !== id || !data.moth ? <Empty>Report unavailable.</Empty> :
        <div className="panel handover">
          <h2>{id}</h2>
          <p>Only reconciled checks are verified. Recorded outcomes may be incomplete.</p>
          <dl>{data.moth.map(({label, value, reference}, i) => (
            <div key={i}><dt>{label}</dt><dd>{value}<small>{reference}</small></dd></div>
          ))}</dl>
        </div>}
    </>
  )
}
