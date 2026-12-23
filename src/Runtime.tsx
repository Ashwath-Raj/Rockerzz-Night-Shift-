import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Empty, Title } from './ui'
import { useJson } from './Runs'

type Reviewer = { id: string; enabled: number }
type Candidate = { id: string; source: string; version: number | null; proposal?: string;
  evaluation?: string; rollback?: string; support?: {run: string; snapshot: string}; config: { priority: string } }
type Review = { id: string; candidate: string; reviewer: string; source: string; state: string; expires_at: number;
  decision: { id: string; outcome: string; rationale?: string; issuedAt: number } | null; canAdmit: boolean }
type ReleaseData = {
  status: { environment: string; repository: string; version: number; head: string; paused: boolean; generation: number }
  reviewers: Reviewer[]; releases: Candidate[]; queue: Review[]
  decisions: { keyId: string; signature: string; payload: {
    id: string; reviewer: string; issuedAt: number; outcome: string; rationale?: string; candidate: string
  } }[]
  audit: { id: number; at: number; event: string; action?: string; outcome?: string; shift?: string }[]
}
type Refund = { refund: string; state: string; cents: number }
type PaymentData = {
  counts: { events: number; reconciliations: number }
  events: (Refund & { id: string; receivedAt: string; type: string })[]
  reconciliations: {
    digest: string; charge: string; observedAt: string; mode: string; status: string; oracle: string; capture: number;
    currency: string; refunds: Refund[]; issues: { refund?: string; reason: string }[]
  }[]
}
type Partition = { part: number; phase: string; attempt?: number; pid?: number; checked?: number; citation?: string; last?: string }
type WorkerRun = { id: string; revision: string; mode: string; closed: boolean; cancelled: boolean; error?: string; partitions: Partition[];
  timeline: { citation: string; at: string; event: string; part: number }[]
  agents: { role: string; at: string; citation: string }[]; completed: string[]; next: string[] }
const date = (value: number) => new Date(value).toISOString()

async function callRuntime<T>(route: string, token: string, body?: unknown) {
  const response = await fetch('/api/platform/' + route, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: 'Bearer ' + token, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    cache: 'no-store',
    redirect: 'error',
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error ?? 'Local operation failed.')
  return result as T
}

function notice(error: unknown) {
  return error instanceof Error && !(error instanceof SyntaxError) ? error.message : 'Local runtime endpoint unavailable.'
}

function ReadRuntime<T>({ route, children }: { route: string; children: (data: T | null, refresh: () => void) => ReactNode }) {
  const [token, setToken] = useState('')
  const [result, setResult] = useState<{data: T | null} | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function refresh(value: string) {
    setPending(true)
    setError('')
    try {
      setResult(await callRuntime<{data: T | null}>(route, value))
      setToken(value)
    } catch (error) {
      setError(notice(error))
      setResult(null)
    } finally { setPending(false) }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void refresh(String(new FormData(event.currentTarget).get('access') ?? ''))
  }
  return (
    <>
      <form className="panel evidence-search-form" onSubmit={submit}>
        <label>Local evidence token<input name="access" type="password" autoComplete="off" maxLength={128} required /></label>
        <button type="submit" className="btn" disabled={pending}>{result ? 'Refresh saved records' : 'Open saved records'}</button>
      </form>
      {pending && <p role="status">Loading local records…</p>}
      {error && <p role="alert">{error}</p>}
      {result && children(result.data, () => { void refresh(token) })}
    </>
  )
}

function WriteRuntime({ route, label, payload, onResult }: {
  route: string; label: string; payload: (fields: FormData) => unknown; onResult: () => void
}) {
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setPending(true)
    setError('')
    setStatus('')
    try {
      await callRuntime(route, String(fields.get('control') ?? ''), payload(fields))
      setStatus('Operation recorded.')
      onResult()
    } catch (error) { setError(notice(error)) }
    finally { setPending(false) }
  }
  return <form className="evidence-search-form" onSubmit={submit}>
    <label>Local control token<input name="control" type="password" autoComplete="off" maxLength={128} required /></label>
    <button type="submit" className="btn" disabled={pending}>{label}</button>
    {status && <p role="status">{status}</p>}{error && <p role="alert">{error}</p>}
  </form>
}

function ReleaseActions({ data, refresh }: { data: ReleaseData; refresh: () => void }) {
  const [action, setAction] = useState('assign')
  const [pending, setPending] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const candidates = data.releases.filter(candidate => candidate.version === null &&
    !data.queue.some(review => review.candidate === candidate.id))
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const value = (key: string) => String(fields.get(key) ?? '').trim()
    setPending(true)
    setError('')
    setStatus('')
    try {
      const receipt = action === 'decide' ? JSON.parse(value('receipt')) : undefined
      await callRuntime('releases', value('control'), {
        action: action === 'hold' ? (data.status.paused ? 'clear-pause' : 'pause') : action,
        id: value('id'), reviewer: value('reviewer'), candidate: value('candidate'),
        shift: value('shift'), decision: value('decision'), publicKey: value('publicKey'), receipt,
      })
      setStatus('Operation recorded in the release audit.')
      refresh()
    } catch (error) { setError(notice(error)) }
    finally { setPending(false) }
  }
  return (
    <section className="panel ops-panel">
      <h2>Local release controls</h2>
      <form className="evidence-search-form" onSubmit={submit}>
        <label>Operation<select value={action} onChange={event => setAction(event.target.value)}>
          <option value="assign">Assign candidate review</option>
          <option value="enroll">Enroll reviewer public key</option>
          <option value="decide">Submit a signed review</option>
          <option value="admit">Admit an approved release</option>
          <option value="hold">{data.status.paused ? 'Clear emergency hold' : 'Place emergency hold'}</option>
          <option value="revoke">Revoke reviewer access</option>
        </select></label>
        {action === 'assign' && <>
          <label>Review request ID<input name="id" maxLength={96} required /></label>
          <label>Evaluated candidate<select name="candidate" required>
            <option value="">Select candidate</option>
            {candidates.map(row => <option key={row.id} value={row.id}>{row.proposal ?? row.id}</option>)}
          </select></label>
        </>}
        {['assign', 'revoke'].includes(action) && <label>Enrolled reviewer<select name="reviewer" required>
          <option value="">Select reviewer</option>
          {data.reviewers.filter(row => row.enabled).map(row => <option key={row.id}>{row.id}</option>)}
        </select></label>}
        {action === 'enroll' && <>
          <label>New reviewer ID<input name="reviewer" required maxLength={96} /></label>
          <label>Ed25519 public key<textarea name="publicKey" required maxLength={1024} rows={4} /></label>
        </>}
        {action === 'decide' && <label>Signed review envelope<textarea name="receipt" rows={4} required maxLength={10000} /></label>}
        {action === 'admit' && <>
          <label>New shift ID<input name="shift" required maxLength={96} /></label>
          <label>Approval decision<select name="decision" required>
            <option value="">Select recorded approval</option>
            {data.queue.filter(row => row.canAdmit && row.decision).map(row =>
              <option key={row.id}>{row.decision!.id}</option>)}
          </select></label>
        </>}
        <label>Local control token<input name="control" type="password" autoComplete="off" maxLength={128} required /></label>
        <button type="submit" className="btn" disabled={pending}>Apply operation</button>
      </form>
      {status && <p role="status">{status}</p>}{error && <p role="alert">{error}</p>}
    </section>
  )
}

export function Releases() {
  return <>
    <Title subtitle="Local configuration releases, signed reviews and admission history.">Review and releases</Title>
    <ReadRuntime<ReleaseData> route="releases">{(data, refresh) => !data ?
      <Empty>No local release store. Initialize it with the evolution command.</Empty> : <>
        <section className="panel ops-panel">
          <h2>Operating release {data.status.version}</h2>
          <p>{data.status.repository} · {data.status.environment} · {data.status.paused ? 'Emergency hold' : 'Admissions open'}</p>
          <p>Release digest <code>{data.status.head}</code> · authorization generation {data.status.generation}</p>
        </section>
        <section className="panel ops-panel">
          <h2>Assigned reviews</h2>
          {!data.queue.length && <p>No assigned reviews.</p>}
          <ul>{data.queue.map(row => <li key={row.id}>
            <strong>{row.id} · {row.state}</strong> · {row.reviewer} · expires {date(row.expires_at)}
            <div>Candidate <code>{row.candidate}</code> · revision <code>{row.source}</code></div>
            {row.decision && <p>{row.decision.outcome} · {date(row.decision.issuedAt)} · {row.decision.rationale}</p>}
          </li>)}</ul>
        </section>
        <section className="panel ops-panel">
          <h2>Release history</h2>
          <ul>{data.releases.map(row => <li key={row.id}>
            <strong>{row.version === null ? 'Candidate' : 'Version ' + row.version} · {row.proposal ?? row.config.priority}</strong>
            <div>Release <code>{row.id}</code> · revision <code>{row.source}</code></div>
            {row.evaluation && <div>Evaluation <code>{row.evaluation}</code></div>}
            {row.support && <div>Worker evidence {row.support.run} · snapshot <code>{row.support.snapshot}</code></div>}
            {row.rollback && <div>Restores <code>{row.rollback}</code></div>}
          </li>)}</ul>
        </section>
        <ReleaseActions data={data} refresh={refresh} />
        <section className="panel ops-panel">
          <h2>Signed decision history</h2>
          {!data.decisions.length && <p>No signed decisions recorded.</p>}
          {data.decisions.map(({keyId,signature,payload}) => <details key={payload.id}>
            <summary>{payload.id} · {payload.outcome} · {payload.reviewer}</summary>
            <p>{date(payload.issuedAt)} · {payload.rationale ?? 'No rationale recorded.'}</p>
            <div>Candidate <code>{payload.candidate}</code></div>
            <div>Signing key <code>{keyId}</code></div>
            <div>Signature <code>{signature}</code></div>
          </details>)}
        </section>
        <section className="panel ops-panel">
          <h2>Audit history</h2>
          <ol>{[...data.audit].reverse().map(row =>
            <li key={row.id}>{date(row.at)} · {row.event} · {row.action ?? row.outcome ?? row.shift}</li>)}</ol>
        </section>
      </>}</ReadRuntime>
  </>
}

export function Payments() {
  return <>
    <Title subtitle="Saved Stripe sandbox observations and the independent refund oracle.">Payment reconciliation</Title>
    <ReadRuntime<PaymentData> route="payments">{data => !data ? <Empty>No local sandbox ledger yet.</Empty> :
      <section className="panel ops-panel">
        <h2>Sandbox audit</h2>
        <p>{data.counts.events} webhook events · {data.counts.reconciliations} reconciliations</p>
        <h3>Reconciliation results</h3>
        {!data.reconciliations.length && <p>No provider snapshots have been reconciled.</p>}
        {data.reconciliations.map(row => <details key={row.digest}>
          <summary>{row.charge} · {row.status} · {row.observedAt}</summary>
          <p>Snapshot source {row.mode === 'stripe-sandbox-api' ? 'Stripe sandbox API' : row.mode === 'synthetic-test' ? 'Synthetic response' : 'Provenance not recorded'}</p>
          <p>Captured {row.capture} minor units ({row.currency}) · oracle {row.oracle}</p>
          <p>Receipt <code>{row.digest}</code></p>
          <ul>{row.refunds.map(item => <li key={item.refund}>{item.refund} · {item.cents} minor units · {item.state}</li>)}</ul>
          {!!row.issues.length && <ul>{row.issues.map((issue, i) =>
            <li key={i}>{issue.refund ?? row.charge} · {issue.reason}</li>)}</ul>}
        </details>)}
        <h3>Signed webhook observations</h3>
        {!data.events.length && <p>No signed refund events have arrived.</p>}
        <ul>{data.events.map(row =>
          <li key={row.id}>{row.receivedAt} · {row.id} · {row.type} · {row.refund} · {row.state}</li>)}</ul>
      </section>}</ReadRuntime>
  </>
}

export function Workers() {
  const [version, setVersion] = useState(0)
  const refresh = () => setVersion(value => value + 1)
  const { data, state } = useJson<{runs: WorkerRun[]}>('/api/platform/workers', version)
  useEffect(() => {
    const timer = window.setInterval(() => setVersion(value => value + 1), 4000)
    return () => window.clearInterval(timer)
  }, [])
  return <>
    <Title subtitle="Local processes, leases and committed refund partitions."
      action={<button type="button" className="btn" onClick={refresh}>Refresh workers</button>}>Worker history</Title>
    {state === 'loading' && !data && <p role="status">Loading worker history…</p>}
    {state === 'error' && <p role="alert">Worker evidence endpoint unavailable.</p>}
    {data?.runs.length === 0 && <Empty>No local worker rehearsals. Run npm run workers -- run 2.</Empty>}
    {data?.runs.map(run => <section className="panel ops-panel" key={run.id}>
      <h2>{run.id}</h2>
      {run.error ? <p role="alert">{run.error}</p> : <>
        <p>Source revision <code>{run.revision}</code> · {run.mode} · {run.closed ? 'Closed' : run.cancelled ? 'Stop requested' : 'Open'}</p>
        <div className="table-scroll"><table>
          <thead><tr><th>Partition</th><th>State</th><th>PID</th><th>Attempt</th><th>Histories</th><th>Last evidence</th></tr></thead>
          <tbody>{run.partitions.map(row => <tr key={row.part}>
            <td>{row.part}</td><td>{row.phase}</td><td>{row.pid ?? '—'}</td><td>{row.attempt ?? '—'}</td>
            <td>{row.checked ?? '—'}</td><td>{row.last} {row.citation}</td>
          </tr>)}</tbody>
        </table></div>
        {!!run.agents.length && <details>
          <summary>Recorded Omega activity</summary>
          <p>Completed {run.completed.join(', ') || 'none'} · next {run.next.join(', ') || 'none'}</p>
          <ul>{run.agents.map(agent => <li key={agent.citation}>{agent.at} · {agent.role} · {agent.citation}</li>)}</ul>
        </details>}
        <details><summary>Recorded worker events</summary><ul>{run.timeline.map(row =>
          <li key={row.citation}>{row.at} · {row.event} · partition {row.part} · {row.citation}</li>)}</ul></details>
        {!run.closed && !run.cancelled && <WriteRuntime route="stop" label="Request worker stop"
          payload={() => ({kind:'workers',run:run.id})} onResult={refresh} />}
      </>}
    </section>)}
  </>
}
