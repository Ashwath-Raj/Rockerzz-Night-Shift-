import { useEffect, useState, useRef } from 'react'
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Clock3,
  Copy,
  Filter,
  GitCommitHorizontal,
  Layers,
  Pause,
  Play,
  RotateCcw,
  TriangleAlert,
  ListTree,
  Check,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import { events, witness, firstDifference, money, shift, order, type LedgerEvent } from './data'
import { useRoute, setQuery } from './routing'
import { Empty, Title, DataState } from './ui'

const max = events.reduce((high, e) => Math.max(high, e.original, e.candidate), 1)
const windowSize = 8

function Plot({
  trace,
  current,
  select,
}: {
  trace: LedgerEvent[]
  current: number
  select: (index: number) => void
}) {
  const start = Math.max(0, Math.min(current - 3, trace.length - windowSize))
  const visible = trace.slice(start, start + windowSize)
  const diff = trace.indexOf(firstDifference)
  const x = (i: number) => ((i + 0.4) * 1000) / (visible.length - 0.2)
  const y = (value: number) => 160 - (value * 160) / max
  function line(series: 'original' | 'candidate') {
    return (
      'M0 ' +
      y(trace[start - 1]?.[series] ?? 0) +
      ' ' +
      visible.map((e, i) => 'H' + x(i) + 'V' + y(e[series])).join(' ') +
      'H1000'
    )
  }
  const point = trace[current]
  return (
    <div className="plot">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="gridline" style={{ top: i * 25 + '%' }}>
          <span>{money((max * (4 - i)) / 4)}</span>
        </div>
      ))}
      <svg viewBox="0 0 1000 160" preserveAspectRatio="none" aria-hidden="true" className="lines">
        <defs>
          <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse">
            <path
              d="M-1 1L1 -1M0 7L7 0M6 8L8 6"
              stroke="var(--accent)"
              strokeOpacity=".22"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <path d={line('candidate') + 'V160H0Z'} fill="var(--pine)" opacity=".045" />
        <path
          d={line('original') + 'V160H0Z ' + line('candidate') + 'V160H0Z'}
          fill="url(#hatch)"
          fillRule="evenodd"
        />
        <path
          d={line('original')}
          stroke="var(--accent)"
          strokeWidth="2.6"
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={line('candidate')}
          stroke="var(--pine)"
          strokeWidth="2.5"
          strokeDasharray="7 5"
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {diff >= start && diff < start + visible.length && (
        <div
          className={
            'divergence' +
            (diff - start === visible.length - 1 ? ' end' : diff - start < 2 ? ' start' : '')
          }
          style={{ left: x(diff - start) / 10 + '%' }}
        >
          <button onClick={() => select(diff)}>
            <TriangleAlert />
            First divergence
          </button>
        </div>
      )}
      {visible.map((event, i) => (
        <button
          key={event.id}
          className="point"
          style={{ left: x(i) / 10 + '%', width: 100 / visible.length + '%' }}
          aria-label={
            event.time +
            ', ' +
            event.label +
            ', original ' +
            money(event.original) +
            ', candidate ' +
            money(event.candidate)
          }
          aria-pressed={point === event}
          onClick={() => select(start + i)}
        >
          {event.original !== event.candidate && (
            <i className="original" style={{ top: y(event.original) / 1.6 + '%' }} />
          )}
          <i className="candidate" style={{ top: y(event.candidate) / 1.6 + '%' }} />
          <span>
            {event.time.length > 10
              ? (event.time.match(/\d\d:\d\d:\d\d/)?.[0] ?? event.time.slice(0, 8))
              : event.time}
          </span>
        </button>
      ))}
    </div>
  )
}

function Inspector({ event }: { event: LedgerEvent }) {
  const { query } = useRoute()
  const tabs = ['Payload', 'Effects', 'Evidence']
  const tab = tabs.find((t) => t === query.get('tab')) ?? tabs[0]
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const payload = { event_id: event.id, order_id: order, ...event.payload }
  const parts = JSON.stringify(payload, null, 2).split(/("[^"]*"|\d+)/g)
  return (
    <section className="inspect">
      <div className="bar">
        <h2>Event inspector</h2>
        <code>{event.id}</code>
      </div>
      <div className="tabs">
        {tabs.map((t) => (
          <button key={t} aria-pressed={t === tab} onClick={() => setQuery({ tab: t })}>
            {t}
          </button>
        ))}
      </div>
      <div className="inspect-body">
        {tab === 'Payload' && (
          <div className="code">
            <button
              className="icon"
              aria-label={copied ? 'Copied' : 'Copy payload'}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(JSON.stringify(payload, null, 2))
                  setCopied(true)
                  setTimeout(() => setCopied(false), 1600)
                } catch {
                  setCopyFailed(true)
                }
              }}
            >
              {copied ? <Check /> : <Copy />}
            </button>
            <pre>
              {parts.map((part, i) => (
                <span
                  key={i}
                  className={
                    parts[i + 1]?.startsWith(':') ? 'key' : part.startsWith('"') ? 'string' : ''
                  }
                >
                  {part}
                </span>
              ))}
            </pre>
            {copyFailed && <small role="status">Select the text to copy it manually.</small>}
          </div>
        )}
        {tab === 'Effects' && (
          <dl>
            <dt>Original total</dt>
            <dd>{money(event.original)}</dd>
            <dt>Candidate total</dt>
            <dd>{money(event.candidate)}</dd>
            <dt>Difference</dt>
            <dd>{money(event.original - event.candidate)}</dd>
          </dl>
        )}
        {tab === 'Evidence' && (
          <div className="links">
            <a href="#execution?op=OP-02">Replay operation · {shift.trace}</a>
            <a href="#verification?file=0">Handler · src/refunds.ts</a>
            <a href="#verification?file=1">Regression test · {shift.candidate}</a>
          </div>
        )}
        <p>{event.note}</p>
        {tab !== 'Payload' && <p>{shift.contract}</p>}
      </div>
    </section>
  )
}

function EventLog({
  trace,
  active,
  choose,
}: {
  trace: LedgerEvent[]
  active: LedgerEvent
  choose: (i: number) => void
}) {
  const { query } = useRoute()
  const filter = query.get('filter') || 'All events'
  const [width, setWidth] = useState(61)
  const panel = useRef<HTMLDivElement>(null)
  const rows = trace.filter((e) => filter === 'All events' || e.kind === filter)
  const reverse = query.get('sort') === 'desc'
  if (reverse) rows.reverse()
  const size = 25
  const lastPage = Math.max(0, Math.ceil(rows.length / size) - 1)
  const activePage = Math.max(0, Math.floor(rows.indexOf(active) / size))
  const requested = Number(query.get('page') ?? activePage)
  const page =
    Number.isInteger(requested) && requested >= 0 && requested <= lastPage ? requested : activePage
  const start = page * size
  function resize(value: number) {
    setWidth(Math.min(70, Math.max(49, Math.round(value))))
  }
  return (
    <div
      ref={panel}
      className="split panel"
      style={{ gridTemplateColumns: width + '% 1px minmax(0,1fr)' }}
    >
      <section className="log">
        <div className="bar">
          <h2>
            Event log <span className="number">{rows.length}</span>
          </h2>
          <label className="select">
            <Filter />
            {filter}
            <ChevronDown />
            <select
              aria-label="Filter events"
              value={filter}
              onChange={(e) => setQuery({ filter: e.target.value, page: undefined })}
            >
              {['All events', 'Input', 'Ledger', 'Transport', 'Divergence'].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        </div>
        {rows.length > 0 && !rows.includes(active) && (
          <div className="notice">
            Selected event outside filter{' '}
            <button className="btn" onClick={() => setQuery({ filter: undefined, page: undefined })}>
              Clear filter
            </button>
          </div>
        )}
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th aria-sort={reverse ? 'descending' : 'ascending'}>
                  <button onClick={() => setQuery({ sort: reverse ? 'asc' : 'desc', page: undefined })}>
                    <span className="compact">Event · </span>Time <ChevronsUpDown />
                  </button>
                </th>
                <th>Event</th>
                <th>Original</th>
                <th>Candidate</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(start, start + size).map((e) => (
                <tr
                  key={e.id}
                  className={active === e ? 'selected' : ''}
                  onClick={() => choose(trace.indexOf(e))}
                >
                  <td>
                    <time>{e.time}</time>
                  </td>
                  <td>
                    <button aria-pressed={active === e}>
                      <span className={'event-dot ' + e.kind} />
                      {e.label}
                    </button>
                    <time className="compact">{e.time}</time>
                  </td>
                  <td className={e.original !== e.candidate ? 'rust' : ''}>{money(e.original)}</td>
                  <td>{money(e.candidate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <Empty>No events match this filter.</Empty>}
        {lastPage > 0 && (
          <div className="bar">
            <button
              className="btn"
              disabled={!page}
              onClick={() => setQuery({ page: String(page - 1) })}
            >
              Previous
            </button>
            <span>
              {page + 1} / {lastPage + 1}
            </span>
            <button
              className="btn"
              disabled={page === lastPage}
              onClick={() => setQuery({ page: String(page + 1) })}
            >
              Next
            </button>
          </div>
        )}
      </section>
      <div
        className="separator"
        role="separator"
        aria-label="Resize event inspector"
        tabIndex={0}
        aria-valuenow={width}
        aria-valuemin={49}
        aria-valuemax={70}
        aria-orientation="vertical"
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
          const rect = panel.current!.getBoundingClientRect()
          resize((100 * (e.clientX - rect.left)) / rect.width)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') resize(width + 2)
          if (e.key === 'ArrowLeft') resize(width - 2)
        }}
      />
      <Inspector key={active.id} event={active} />
    </div>
  )
}

export function Incident() {
  const { query } = useRoute()
  const reduced = query.get('trace') === 'reduced'
  const trace = reduced ? witness : events
  const index = trace.findIndex((e) => e.id === (query.get('event') || firstDifference.id))
  const [playing, play] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [large, enlarge] = useState(false)
  const current = trace[index]
  function choose(n: number) {
    play(false)
    setQuery({ event: trace[n].id, page: undefined })
  }
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => {
      if (index >= trace.length - 1 || index < 0) {
        play(false)
        return
      }
      setQuery({ event: trace[index + 1].id, page: undefined }, true)
    }, 1250 / speed)
    return () => clearTimeout(timer)
  }, [index, trace, playing, speed])
  if (!current) return <DataState state="unknown" />
  return (
    <>
      <Title
        action={
          <a className="btn primary" href="#verification">
            View repair <ArrowRight />
          </a>
        }
        subtitle={
          <>
            <span>
              <ListTree />
              {shift.trace}
            </span>
            <span>
              <GitCommitHorizontal />
              {shift.base}
            </span>
            <span>
              <Clock3 />
              {shift.date} · {events[0].time} UTC
            </span>
          </>
        }
      >
        {shift.title}
        <span className="tag">
          <TriangleAlert />
          Reproduced
        </span>
      </Title>
      <section className={'panel replay' + (large ? ' enlarged' : '')}>
        <div className="bar replay-head">
          <h2>
            <Layers />
            Ledger replay
          </h2>
          <div className="switch">
            {['Original trace', 'Reduced witness'].map((s, i) => (
              <button
                key={s}
                aria-pressed={i === Number(reduced)}
                onClick={() => {
                  play(false)
                  setQuery({
                    trace: i ? 'reduced' : undefined,
                    event: i && !current.required ? firstDifference.id : current.id,
                    filter: undefined,
                    page: undefined,
                  })
                }}
              >
                {s}
              </button>
            ))}
          </div>
          <button
            className="icon"
            aria-label={large ? 'Shrink plot' : 'Enlarge plot'}
            onClick={() => enlarge(!large)}
          >
            {large ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>
        {reduced && (
          <p className="reduction">
            Retained {trace.length} of {events.length} events. Removing the restart and the second refund
            preserves the duplicate A.
          </p>
        )}
        <div className="legend">
          <span>
            <i />
            Original <strong>{money(current.original)}</strong>
          </span>
          <span>
            <i />
            Candidate <strong>{money(current.candidate)}</strong>
          </span>
        </div>
        <Plot trace={trace} current={index} select={choose} />
        <div className="controls">
          <button
            className="icon"
            aria-label="Previous event"
            disabled={index === 0}
            onClick={() => choose(index - 1)}
          >
            <ChevronLeft />
          </button>
          <button
            className="play"
            aria-label={playing ? 'Pause replay' : 'Play replay'}
            onClick={() => {
              if (index === trace.length - 1 && !playing)
                setQuery({ event: trace[0].id, page: undefined }, true)
              play(!playing)
            }}
          >
            {playing ? <Pause /> : index === trace.length - 1 ? <RotateCcw /> : <Play />}
          </button>
          <button
            className="icon"
            aria-label="Next event"
            disabled={index === trace.length - 1}
            onClick={() => choose(index + 1)}
          >
            <ChevronRight />
          </button>
          {trace.length > windowSize ? (
            <input
              className="scrubber"
              type="range"
              aria-label="Replay event"
              min={0}
              max={trace.length - 1}
              value={index}
              onChange={(e) => choose(e.target.valueAsNumber)}
            />
          ) : (
            <div className="scrubber">
              <div className="track">
                <div style={{ width: (index / (trace.length - 1)) * 100 + '%' }} />
              </div>
              {trace.map((e, i) => (
                <button
                  key={e.id}
                  aria-label={'Select ' + e.id}
                  aria-pressed={i === index}
                  className={i <= index ? 'past' : ''}
                  onClick={() => choose(i)}
                />
              ))}
            </div>
          )}
          <span className="step" aria-live="polite">
            Event {index + 1} <span>/ {trace.length}</span>
          </span>
          <label className="select">
            {speed}× <ChevronDown />
            <select
              aria-label="Playback speed"
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
            >
              {[0.5, 1, 1.5, 2].map((n) => (
                <option key={n} value={n}>
                  {n}×
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
      <EventLog trace={trace} active={current} choose={choose} />
    </>
  )
}
