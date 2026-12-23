import { useLayoutEffect, useRef, useState } from 'react'
import { Maximize, Minus, Plus, RotateCcw } from 'lucide-react'
import { operations, shift } from './data'
import { exampleHref, setQuery, useRoute } from './routing'
import { DataState, StatusText, Title } from './ui'

const positions = [
  [0, 0],
  [1, 0],
  [2, 0],
  [2, 1],
  [1, 1],
  [0, 2],
  [1, 2],
  [2, 2],
  [0.5, 3],
]
const width = 640
const height = 466
function position(id: string) {
  const [column, row] = positions[operations.findIndex((op) => op.id === id)]
  return { x: 110 + column * 210, y: 62 + row * 114 }
}

function edge(from: string, to: string) {
  const a = position(from),
    b = position(to)
  if (a.y === b.y) {
    const sign = Math.sign(b.x - a.x)
    return 'M' + (a.x + sign * 86) + ' ' + a.y + 'H' + (b.x - sign * 89)
  }
  return 'M' + a.x + ' ' + (a.y + 36) + 'V' + (a.y + 57) + 'H' + b.x + 'V' + (b.y - 39)
}

export function Execution() {
  const { query } = useRoute()
  const selected = operations.find((o) => o.id === (query.get('op') || 'OP-06'))
  const viewport = useRef<HTMLDivElement>(null)
  const origin = useRef({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  useLayoutEffect(() => {
    if (selected && viewport.current && viewport.current.clientWidth < width) moveTo(selected.id)
  }, [selected])
  if (!selected) return <DataState state="unknown" />
  function fit() {
    setZoom(
      Math.min(
        1,
        (viewport.current!.clientWidth - 8) / width,
        (viewport.current!.clientHeight - 8) / height,
      ),
    )
    setPan({ x: 0, y: 0 })
  }
  function scale(delta: number) {
    setZoom((z) => Math.max(0.3, Math.min(1.7, z + delta)))
  }
  function moveTo(id: string) {
    const { x, y } = position(id)
    setZoom(1)
    const frame = viewport.current!
    function offset(size: number, available: number, center: number) {
      const limit = Math.max(0, (size - available) / 2)
      return Math.max(-limit, Math.min(limit, size / 2 - center))
    }
    setPan({ x: offset(width, frame.clientWidth, x), y: offset(height, frame.clientHeight, y) })
  }
  return (
    <>
      <Title subtitle={<>{shift.campaign} · Refund redelivery · Demo snapshot</>}>Execution graph</Title>
      <div className="graph-layout">
        <section className="panel">
          <div className="bar">
            <h2>Workflow</h2>
            <div className="choices">
              <button className="icon" aria-label="Zoom out" onClick={() => scale(-0.15)}>
                <Minus />
              </button>
              <span>{Math.round(zoom * 100)}%</span>
              <button className="icon" aria-label="Zoom in" onClick={() => scale(0.15)}>
                <Plus />
              </button>
              <button className="icon" aria-label="Fit graph" onClick={fit}>
                <Maximize />
              </button>
              <button
                className="icon"
                aria-label="Reset graph"
                onClick={() => {
                  setZoom(1)
                  setPan({ x: 0, y: 0 })
                }}
              >
                <RotateCcw />
              </button>
            </div>
          </div>
          <div
            ref={viewport}
            className="viewport"
            role="group"
            aria-label="Workflow. Drag or use arrow keys on an operation to pan"
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('button')) return
              e.currentTarget.setPointerCapture(e.pointerId)
              origin.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                setPan({ x: e.clientX - origin.current.x, y: e.clientY - origin.current.y })
            }}
            onKeyDown={(e) => {
              if (!e.key.startsWith('Arrow')) return
              e.preventDefault()
              setPan({
                x: pan.x + (e.key === 'ArrowLeft' ? 40 : e.key === 'ArrowRight' ? -40 : 0),
                y: pan.y + (e.key === 'ArrowUp' ? 40 : e.key === 'ArrowDown' ? -40 : 0),
              })
            }}
          >
            <div
              className="graph"
              style={{
                width,
                height,
                transform:
                  'translate(-50%,-50%) translate(' + pan.x + 'px,' + pan.y + 'px) scale(' + zoom + ')',
              }}
            >
              <svg width={width} height={height} aria-hidden="true">
                <defs>
                  <marker id="tip" orient="auto" markerWidth="6" markerHeight="6" refX="5" refY="3">
                    <path d="M0 0L6 3L0 6Z" fill="currentColor" />
                  </marker>
                </defs>
                {operations.flatMap((op) =>
                  op.next.map((id) => (
                    <path
                      key={id + op.id}
                      d={edge(op.id, id)}
                      stroke="currentColor"
                      fill="none"
                      strokeWidth="1.5"
                      strokeDasharray={op.status === 'Failed' ? '4 3' : undefined}
                      markerEnd="url(#tip)"
                    />
                  )),
                )}
              </svg>
              {operations.map((op) => {
                const { x, y } = position(op.id)
                return (
                  <button
                    key={op.id}
                    style={{ left: x, top: y }}
                    aria-pressed={op === selected}
                    onFocus={(e) => {
                      if (!e.currentTarget.matches(':focus-visible')) return
                      const box = e.currentTarget.getBoundingClientRect()
                      const frame = viewport.current!.getBoundingClientRect()
                      if (
                        zoom < 0.8 ||
                        box.left < frame.left ||
                        box.top < frame.top ||
                        box.right > frame.right ||
                        box.bottom > frame.bottom
                      )
                        moveTo(op.id)
                    }}
                    onClick={() => setQuery({ op: op.id })}
                  >
                    {op.title}
                    <StatusText status={op.status} />
                  </button>
                )
              })}
            </div>
          </div>
          <div className="notice">Dashed edge · rejected draft returned for revision</div>
        </section>
        <section className="panel pad">
          <h2>Operation inspector</h2>
          <select
            className="op-select"
            aria-label="Inspect operation"
            value={selected.id}
            onChange={(e) => {
              moveTo(e.target.value)
              setQuery({ op: e.target.value })
            }}
          >
            {operations.map((o) => (
              <option key={o.id} value={o.id}>
                {o.id} · {o.title}
              </option>
            ))}
          </select>
          <StatusText status={selected.status} />
          <p>{selected.reason}</p>
          <dl>
            <dt>Role</dt>
            <dd>{selected.role}</dd>
            <dt>Start · UTC</dt>
            <dd>{selected.start}</dd>
            <dt>Duration</dt>
            <dd>{selected.seconds === null ? 'Unavailable' : selected.seconds + ' s'}</dd>
            <dt>Input</dt>
            <dd>{selected.input}</dd>
            <dt>Output</dt>
            <dd>{selected.output}</dd>
            <dt>Next</dt>
            <dd>
              {selected.next.length
                ? selected.next.map((id) => (
                    <a className="next-op" key={id} href={exampleHref('execution?op=' + id)}>
                      {id}
                    </a>
                  ))
                : 'Terminal'}
            </dd>
          </dl>
          <a href={exampleHref(selected.id === 'OP-06' ? 'recovery' : 'incident')}>
            {selected.id === 'OP-06' ? 'Inspect recovery' : 'Open incident'}
          </a>
        </section>
      </div>
    </>
  )
}
