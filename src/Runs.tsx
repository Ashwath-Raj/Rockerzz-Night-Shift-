import { useEffect, useState } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Empty, Title } from './ui'
import { setQuery, useRoute } from './routing'

type Scalar = string | number | boolean | null
type Event = { at: string | null; event: string; pid?: number; detail: Record<string, Scalar> }
type Run = {
  id: string
  kind: string
  state: string
  last?: string | null
  recovered?: boolean
  start?: { at?: string; release?: string; revision?: string }
  progress?: { rounds?: number; checked?: number; cursor?: Record<string, number>; next?: string }
  result?: Record<string, Scalar>
  gates?: { main?: Record<string, Scalar>; candidate?: Record<string, Scalar> }
  campaigns?: number
  task?: { owner?: string; scope?: string[]; maxAttempts?: number; createdAt?: string }
  edits?: Record<string, Record<string, Scalar> | undefined>
  verified?: { hashes?: string[] }
  next?: string[] | null
  graph?: { id: string; owner: string | null; state: string }[]
  diffs?: { file: string; before: string; after: string }[]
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

function useJson<T>(url: string | null, version: number): Load<T> {
  const [load, setLoad] = useState<Load<T>>({ state: 'loading' })
  useEffect(() => {
    if (!url) return
    let live = true
    setLoad({ state: 'loading' })
    fetch(url, { cache: 'no-store' })
      .then(async (r) => {
        if (!live) return
        if (r.status === 404) return setLoad({ state: 'missing' })
        if (!r.ok || !r.headers.get('content-type')?.includes('json')) throw new Error()
        setLoad({ state: 'ready', data: await r.json() })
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

type Check = [string, 'pass' | 'pending' | 'held', string]

// Every row comes from a saved record; a check with no record yet is pending, never assumed.
function checks(run: Run): Check[] {
  const r = run.result ?? {}
  const gate = (name: string, g?: Record<string, Scalar>): Check => [
    name,
    !g ? 'pending' : g.decision === 'passed' ? 'pass' : 'held',
    g ? String(g.decision) + (g.sha ? ' · ' + short(g.sha) : '') : 'no record',
  ]
  if (run.kind !== 'repair')
    return [
      gate('Main quality gate', run.gates?.main),
      gate('Candidate quality gate', run.gates?.candidate),
      ['Qualified window', r.qualified === true ? 'pass' : r.qualified === false ? 'held' : 'pending', String(r.status ?? 'open')],
    ]
  const edit = (name: string, e?: Record<string, Scalar>): Check => [name, e ? 'pass' : 'pending', e ? 'receipt ' + short(e.hash) : 'no receipt']
  const hashes = run.verified?.hashes?.length
  return [
    edit('Tirion key edit bound', run.edits?.key),
    edit('Tirion regression edit bound', run.edits?.test),
    ['Independent verification', hashes ? 'pass' : 'pending', hashes ? hashes + ' file digests' : 'not run'],
    ['Local verdict', r.status === 'local-pass' ? 'pass' : r.status ? 'held' : 'pending', String(r.status ?? 'open')],
    ['SonarQube', r.sonar === 'passed' ? 'pass' : r.sonar && r.sonar !== 'pending' ? 'held' : 'pending', String(r.sonar ?? 'pending')],
  ]
}
const checkClass = { pass: 'completed', pending: 'running', held: 'held' }

function Detail({ id, version }: { id: string; version: number }) {
  const load = useJson<Run>('/api/evidence/runs/' + encodeURIComponent(id), version)
  if (load.state === 'loading') return <Empty>Loading {id}…</Empty>
  if (load.state !== 'ready' || !load.data)
    return <Empty>{load.state === 'missing' ? 'This run could not be found.' : 'Unable to read this run.'}</Empty>
  const run = load.data
  const r = run.result ?? {}
  return (
    <div className="panel">
      <div className="bar">
        <h2>{run.id}</h2>
        <span className={'status ' + (run.state === 'closed' ? 'completed' : run.state === 'active' ? 'running' : 'held')}>
          {label[run.state] ?? run.state}
        </span>
      </div>
      {run.kind === 'repair' ? (
        <Fields
          rows={[
            ['Owner', run.task?.owner],
            ['Scope', run.task?.scope?.join(', ')],
            ['Next Omega step', run.next?.join(', ') || (run.result ? 'none' : undefined)],
            ['Key edit', run.edits?.key ? short(run.edits.key.hash) + ' · attempt ' + run.edits.key.attempt : undefined],
            ['Regression edit', run.edits?.test ? short(run.edits.test.hash) + ' · ' + run.edits.test.cents + ' cents' : undefined],
            ['Tirion session', run.edits?.key?.session],
            ['Local verdict', r.status],
            ['SonarQube', r.sonar],
            ['Resumed after restart', run.recovered ? 'yes' : 'no'],
          ]}
        />
      ) : (
        <Fields
          rows={[
            ['Status', r.status ?? 'open'],
            ['Qualified', r.qualified === undefined ? undefined : r.qualified ? 'yes' : 'no'],
            ['Resumed', run.recovered ? 'yes' : 'no'],
            ['Revision', run.start?.revision],
            ['Release', run.start?.release],
            ['Rounds', fmt(run.progress?.rounds ?? r.rounds)],
            ['Histories checked', fmt(run.progress?.checked ?? r.checked)],
            ['Interval (s)', typeof r.elapsedMs === 'number' ? fmt(Math.floor(r.elapsedMs / 1000)) : undefined],
            ['Main gate', run.gates?.main ? short(run.gates.main.sha) + ' · ' + run.gates.main.decision : undefined],
            ['Candidate gate', run.gates?.candidate ? '#' + run.gates.candidate.number + ' · ' + run.gates.candidate.decision : 'none'],
            ...Object.entries(run.progress?.cursor ?? {}).map(([k, v]) => [k + ' partitions', v] as [string, Scalar]),
          ]}
        />
      )}
      <h3>Checks</h3>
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
                  <span className={'status ' + checkClass[state]}>{state}</span>
                </td>
                <td>{evidence}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!!run.graph?.length && (
        <>
          <h3>Omega steps</h3>
          <ol className="steps">
            {run.graph.map((s) => (
              <li key={s.id} data-state={s.state}>
                <strong>{s.id}</strong>
                <span>{s.owner ?? 'pending'}</span>
                <span>{s.state === 'done' ? 'Done' : 'Next'}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      {run.diffs?.map((d) => (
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
      {run.proposal && (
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
      <h3>Event log · last {run.timeline?.length ?? 0}</h3>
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
            {[...(run.timeline ?? [])].reverse().map((e, i) => (
              <tr key={i}>
                <td>{e.at?.slice(11, 19) ?? '—'}</td>
                <td>{e.event}</td>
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
    </div>
  )
}

export function Runs() {
  const { query } = useRoute()
  const [version, setVersion] = useState(0)
  const list = useJson<{ runs: Run[] }>('/api/evidence/runs', version)
  const selected = query.get('run')
  return (
    <>
      <Title
        subtitle="Live evidence · read only · from runs/local and .proofshift/repairs on this machine"
        action={
          <button className="btn" onClick={() => setVersion(version + 1)}>
            <RefreshCw /> Refresh
          </button>
        }
      >
        Run evidence
      </Title>
      {list.state === 'loading' && <Empty>Loading runs…</Empty>}
      {(list.state === 'error' || list.state === 'missing') && (
        <Empty>
          <AlertTriangle />
          <h2>Live evidence needs the local dev or preview server.</h2>
          <p>Run npm run dev or npm run preview from the repository. The demo pages still work.</p>
        </Empty>
      )}
      {list.state === 'ready' && !list.data?.runs.length && (
        <Empty>
          <h2>No runs recorded yet.</h2>
          <p>Start one with node engine/night.mjs smoke or node engine/repair.mjs start.</p>
        </Empty>
      )}
      {list.state === 'ready' && !!list.data?.runs.length && (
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
                  {list.data.runs.map((run) => (
                    <tr key={run.id} aria-selected={run.id === selected}>
                      <td>
                        <button onClick={() => setQuery({ run: run.id })}>{run.id}</button>
                      </td>
                      <td>{label[run.state] ?? run.state}</td>
                      <td>{String(run.result?.status ?? 'open')}</td>
                      <td>{fmt(run.progress?.checked)}</td>
                      <td>{run.last?.replace('T', ' ').slice(0, 19) ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {selected && <Detail id={selected} version={version} />}
        </>
      )}
    </>
  )
}
