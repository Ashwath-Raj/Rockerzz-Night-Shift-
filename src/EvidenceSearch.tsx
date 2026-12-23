import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Empty, Title } from './ui'

type Source = { id: string; kind: string; text: string; citation: string; relation?: string; via?: string; distance?: number }
type Run = { run: string; scope: string; observedAt: string }
type Cited = Pick<Source, 'id' | 'text' | 'citation'> & Run & { revision: string }
type Hit = Source & Run & { revision: string; snapshot: string }
type Backend = 'sqlite' | 'neo4j'
type Graph = { anchor: Hit; links: Hit[] }
type Cross = { items: Hit[]; nextOffset: number | null }

async function fetchEvidence<T>(query: URLSearchParams, token: string, signal: AbortSignal): Promise<T> {
  const response = await fetch('/api/platform/evidence?' + query, {
    headers: { Authorization: 'Bearer ' + token }, signal, redirect: 'error',
  })
  const body = await response.json()
  if (!response.ok) throw new Error(body.error || 'Evidence is unavailable.')
  return body
}

function EvidenceCitation({ node }: { node: Hit }) {
  return <div><RunReference run={node} /> · {node.scope} · <code>{node.citation}</code> · <code>{node.revision}</code></div>
}

function GraphPanel({ root, backend, token }: { root: Hit; backend: Backend; token: () => string }) {
  const [current, setCurrent] = useState(root)
  const [relation, setRelation] = useState('')
  const [crossKind, setCrossKind] = useState('shared-revision')
  const [graph, setGraph] = useState<Graph | null>(null)
  const [cross, setCross] = useState<Cross | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  async function load(node: Hit, edge: string, crossRelation: string, offset = 0) {
    request.current?.abort()
    const abort = new AbortController()
    request.current = abort
    setCurrent(node)
    setGraph(null)
    setCross(null)
    setError('')
    setPending(true)
    const key = { snapshot: node.snapshot, id: node.id, backend }
    const traversal = new URLSearchParams({ ...key, view: 'graph', depth: '3', ...(edge ? {relation:edge} : {}) })
    const otherRuns = new URLSearchParams({ ...key, view: 'cross', relation: crossRelation, limit: '5', offset: String(offset) })
    try {
      const [walk, next] = await Promise.all([
        fetchEvidence<Graph>(traversal, token(), abort.signal),
        fetchEvidence<Cross>(otherRuns, token(), abort.signal),
      ])
      if (abort.signal.aborted) return
      setGraph(walk)
      setCross(next)
    } catch (error) {
      if (!abort.signal.aborted) setError(error instanceof Error ? error.message : 'Evidence is unavailable.')
    } finally {
      if (!abort.signal.aborted) setPending(false)
    }
  }
  return <details onToggle={event => {
    if (event.currentTarget.open && !request.current) void load(root, relation, crossKind)
  }}>
    <summary>Related evidence</summary>
    {current.id !== root.id || current.snapshot !== root.snapshot ? <p>
      <button type="button" className="btn" onClick={() => { void load(root, relation, crossKind) }}>Back to search finding</button> {current.text}
    </p> : null}
    <form className="evidence-search-form" onSubmit={event => { event.preventDefault(); void load(current, relation, crossKind) }}>
      <label>Graph relationship<input value={relation} onChange={event => setRelation(event.target.value.trim())}
        placeholder="Any relationship" maxLength={80} /></label>
      <label>Cross-run connection<select value={crossKind} onChange={event => setCrossKind(event.target.value)}>
        <option value="shared-revision">Same pinned revision</option>
        <option value="shared-failure-family">Same verified failure family</option>
        {backend === 'neo4j' && <option value="revision-lineage">Verified Git ancestry</option>}
      </select></label>
      <button type="submit" className="btn" disabled={pending}>Explore relationships</button>
    </form>
    {pending && <p role="status">Loading evidence links…</p>}
    {error && <p role="alert">{error}</p>}
    {graph && <ul>{graph.links.map(node => <li key={node.id}>
      <button type="button" className="btn" onClick={() => { void load(node, relation, crossKind) }}>{node.text}</button>
      <div>{node.distance} {node.distance === 1 ? 'hop' : 'hops'} · {node.relation} · via <code>{node.via}</code></div>
      <EvidenceCitation node={node} />
    </li>)}</ul>}
    {cross && <>
      <h4>Evidence from other runs</h4>
      {!cross.items.length && <p>No recorded relation on this page.</p>}
      <ul>{cross.items.map(node => <li key={node.snapshot + node.id}>
        <button type="button" className="btn" onClick={() => { void load(node, relation, crossKind) }}>{node.text}</button>
        <div>{node.relation}</div><EvidenceCitation node={node} />
      </li>)}</ul>
      {cross.nextOffset !== null && <button type="button" className="btn"
        onClick={() => { void load(current, relation, crossKind, cross.nextOffset ?? 0) }}>Next related runs</button>}
    </>}
  </details>
}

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
  const [backend, setBackend] = useState<Backend | null>(null)
  const [nextOffset, setNextOffset] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  useEffect(() => () => request.current?.abort(), [])

  const lastQuery = useRef<URLSearchParams | null>(null)
  function token() {
    const field = form.current?.elements.namedItem('token')
    return field instanceof HTMLInputElement ? field.value : ''
  }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const query = new URLSearchParams()
    for (const key of ['q', 'run', 'revision', 'kind', 'worker', 'scope', 'backend']) {
      const value = String(fields.get(key) ?? '').trim()
      if (value) query.set(key, value)
    }
    await runSearch(query)
  }

  async function runSearch(query: URLSearchParams) {
    request.current?.abort()
    const searchRequest = new AbortController()
    request.current = searchRequest
    setError('')
    setMatches(null)
    setCitations([])
    setBackend(null)
    setNextOffset(null)
    setPending(true)
    try {
      const body = await fetchEvidence<{ backend: Backend; matches: Hit[]; handover: { records: Cited[] }; nextOffset: number | null }>(
        query, token(), searchRequest.signal)
      if (searchRequest.signal.aborted) return
      setMatches(body.matches)
      setCitations(body.handover.records)
      setBackend(body.backend)
      setNextOffset(body.nextOffset)
      lastQuery.current = new URLSearchParams(query)
      lastQuery.current.set('backend', body.backend)
    } catch (error) {
      if (!searchRequest.signal.aborted) setError(error instanceof Error ? error.message : 'Evidence is unavailable.')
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
        <label>Evidence scope<select name="scope">
          <option value="">Any scope</option>
          {['verified local run', 'reconciled public extract', 'verified worker rehearsal'].map(scope =>
            <option key={scope}>{scope}</option>)}
        </select></label>
        <label>Graph backend<select name="backend">
          <option value="">Server default</option><option value="sqlite">SQLite</option><option value="neo4j">Neo4j</option>
        </select></label>
        <label>Local operator token<input name="token" type="password" autoComplete="off" required maxLength={128} /></label>
        <button className="btn" type="submit" disabled={pending}>Search evidence</button>
      </form>
      {pending && <p role="status">Searching saved records…</p>}
      {error && <p role="alert" className="panel">{error}</p>}
      {backend && <p role="status">Evidence backend · {backend === 'neo4j' ? 'Neo4j' : 'SQLite'}</p>}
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
                {backend && <GraphPanel root={hit} backend={backend} token={token} />}
                <p className="bar">
                  <button type="button" className="btn" disabled={pending} onClick={() => follow(hit.run, 'failed lost rejected duplicate interrupted', 'failure')}>What failed?</button>
                  <button type="button" className="btn" disabled={pending} onClick={() => follow(hit.run, 'refund replay qualification verified campaign', 'verification')}>What was verified?</button>
                </p>
              </li>
            ))}
          </ul>
          {nextOffset !== null && <button type="button" className="btn" disabled={pending}
            onClick={() => {
              const query = new URLSearchParams(lastQuery.current ?? undefined)
              query.set('offset', String(nextOffset))
              void runSearch(query)
            }}>Next evidence page</button>}
        </section>
      )}
    </>
  )
}
