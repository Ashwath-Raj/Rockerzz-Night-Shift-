import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Empty, Title } from './ui'

type Source = { id: string; kind: string; text: string; citation: string }
type Run = { run: string; scope: string; observedAt: string }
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
  const request = useRef<AbortController | null>(null)
  const [matches, setMatches] = useState<Hit[] | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  useEffect(() => () => request.current?.abort(), [])

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const query = new URLSearchParams()
    for (const key of ['q', 'run', 'revision']) {
      const value = String(fields.get(key) ?? '').trim()
      if (value) query.set(key, value)
    }
    request.current?.abort()
    const searchRequest = new AbortController()
    request.current = searchRequest
    setError('')
    setMatches(null)
    setPending(true)
    try {
      const response = await fetch('/api/platform/evidence?' + query, {
        headers: { Authorization: 'Bearer ' + String(fields.get('token') ?? '') },
        signal: searchRequest.signal,
        redirect: 'error',
      })
      const body = await response.json()
      if (searchRequest.signal.aborted) return
      if (response.ok) setMatches(body.matches)
      else setError(body.error || 'Evidence search is unavailable.')
    } catch {
      if (!searchRequest.signal.aborted) setError('Open the local ProofShift server to search saved evidence.')
    } finally {
      if (!searchRequest.signal.aborted) setPending(false)
    }
  }

  return (
    <>
      <Title subtitle="Moth evidence from verified local runs, worker rehearsals and the reconciled public qualification.">
        Evidence search
      </Title>
      <form className="panel evidence-search-form" onSubmit={search}>
        <label>Search terms<input name="q" placeholder="duplicate refund" required maxLength={240} /></label>
        <label>Run ID<input name="run" maxLength={32} placeholder="Optional" /></label>
        <label>Full source revision<input name="revision" maxLength={40} placeholder="Optional" /></label>
        <label>Local operator token<input name="token" type="password" autoComplete="off" required maxLength={128} /></label>
        <button className="btn" type="submit" disabled={pending}>Search evidence</button>
      </form>
      {pending && <p role="status">Searching saved records…</p>}
      {error && <p role="alert" className="panel">{error}</p>}
      {matches?.length === 0 && <Empty>No saved evidence matches these terms and filters.</Empty>}
      {!!matches?.length && (
        <section aria-label="Search results">
          <p role="status">{matches.length} matches</p>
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
                      {hit.related.map(item => <li key={item.id}>{item.text} · <code>{item.citation}</code></li>)}
                      {hit.sameRevision.map(run => <li key={run.run}>Same revision · <RunReference run={run} /> · {run.scope}</li>)}
                    </ul>
                  </details>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
