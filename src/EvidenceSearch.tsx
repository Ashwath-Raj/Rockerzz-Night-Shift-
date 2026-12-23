import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Empty, Title } from './ui'

type Source = { id: string; kind: string; text: string; citation: string; relation?: string; via?: string; distance?: number }
type Run = { run: string; scope: string; observedAt: string }
type Cited = Pick<Source, 'id' | 'text' | 'citation'> & Run & { revision: string }
type Hit = Source & Run & { revision: string; snapshot: string; related: Source[]; sameRevision: Run[] }

function runLink(run: Run) {
  if (run.scope === 'reconciled public extract') return '#report'
  if (run.scope === 'verified local run') return '#report?run=' + encodeURIComponent(run.run)
  return null
}

function RunReference({ run }: { run: Run }) {
  const link = runLink(run)
  return link ? <a href={link}>{run.run}</a> : <code>{run.run}</code>
}

export function EvidenceSearch() {
  const form = useRef<HTMLFormElement | null>(null)
  const request = useRef<AbortController | null>(null)
  const [matches, setMatches] = useState<Hit[] | null>(null)
  const [citations, setCitations] = useState<Cited[]>([])
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  useEffect(() => () => request.current?.abort(), [])

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const query = new URLSearchParams()
    for (const key of ['q', 'run', 'revision', 'kind', 'worker']) {
      const value = String(fields.get(key) ?? '').trim()
      if (value) query.set(key, value)
    }
    request.current?.abort()
    const searchRequest = new AbortController()
    request.current = searchRequest
    setError('')
    setMatches(null)
    setCitations([])
    setPending(true)
    try {
      const response = await fetch('/api/platform/evidence?' + query, {
        headers: { Authorization: 'Bearer ' + String(fields.get('token') ?? '') },
        signal: searchRequest.signal,
        redirect: 'error',
      })
      const body = await response.json()
      if (searchRequest.signal.aborted) return
      if (response.ok) {
        setMatches(body.matches)
        setCitations(body.handover.records)
      }
      else setError(body.error || 'Evidence search is unavailable.')
    } catch {
      if (!searchRequest.signal.aborted) setError('Open the local ProofShift server to search saved evidence.')
    } finally {
      if (!searchRequest.signal.aborted) setPending(false)
    }
  }

  function follow(run: string, query: string, kind: string) {
    if (!form.current) return
    const { elements } = form.current
    const fields = { q: query, run, revision: '', worker: '', kind }
    for (const [name, value] of Object.entries(fields)) {
      const input = elements.namedItem(name)
      if (input instanceof HTMLInputElement || input instanceof HTMLSelectElement) input.value = value
    }
    form.current.requestSubmit()
  }

  return (
    <>
      <Title subtitle="Moth evidence from verified local runs, worker rehearsals and the reconciled public qualification.">
        Evidence search
      </Title>
      <form ref={form} className="panel evidence-search-form" onSubmit={search}>
        <label>Search terms<input name="q" placeholder="duplicate refund" required maxLength={240} /></label>
        <label>Run ID<input name="run" maxLength={32} placeholder="Optional" /></label>
        <label>Full source revision<input name="revision" maxLength={40} placeholder="Optional" /></label>
        <label>Evidence type<select name="kind"><option value="">Any type</option>
          {['run', 'campaign', 'investigation', 'failure', 'recovery', 'worker', 'patch', 'verification', 'ledger', 'gate', 'review'].map(kind =>
            <option key={kind}>{kind}</option>)}
        </select></label>
        <label>Worker PID<input name="worker" inputMode="numeric" maxLength={10} placeholder="Optional" /></label>
        <label>Local operator token<input name="token" type="password" autoComplete="off" required maxLength={128} /></label>
        <button className="btn" type="submit" disabled={pending}>Search evidence</button>
      </form>
      {pending && <p role="status">Searching saved records…</p>}
      {error && <p role="alert" className="panel">{error}</p>}
      {matches?.length === 0 && <Empty>No saved evidence matches these terms and filters.</Empty>}
      {!!matches?.length && (
        <section aria-label="Search results">
          <p role="status">{matches.length} matches</p>
          <details className="panel ops-panel">
            <summary>Moth handover from this search</summary>
            <ul>{citations.map((row, i) => <li key={row.run + row.id + i}>{row.text}
              <div><RunReference run={row} /> · {row.observedAt} · <code>{row.citation}</code> · <code>{row.revision}</code></div>
            </li>)}</ul>
          </details>
          <ul className="evidence-hits">
            {matches.map(hit => (
              <li key={hit.snapshot + hit.id} className="panel">
                <h3>{hit.text}</h3>
                <p><RunReference run={hit} /> · {hit.scope} · {hit.observedAt}</p>
                <p>Source <code>{hit.citation}</code> · revision <code>{hit.revision}</code></p>
                {(hit.related.length > 0 || hit.sameRevision.length > 0) && (
                  <details>
                    <summary>Related evidence</summary>
                    <ul>
                      {hit.related.map(item => <li key={item.id}><span>{item.distance} {item.distance === 1 ? 'hop' : 'hops'} · {item.relation}</span> · {item.text}
                        <div><code>{item.citation}</code> · via <code>{item.via}</code></div></li>)}
                      {hit.sameRevision.map(run => <li key={run.run}>Same revision · <RunReference run={run} /> · {run.scope}</li>)}
                    </ul>
                  </details>
                )}
                <p className="bar">
                  <button type="button" className="btn" disabled={pending} onClick={() => follow(hit.run, 'failed lost rejected duplicate interrupted', 'failure')}>What failed?</button>
                  <button type="button" className="btn" disabled={pending} onClick={() => follow(hit.run, 'refund replay qualification verified campaign', 'verification')}>What was verified?</button>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
