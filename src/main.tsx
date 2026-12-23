import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  FlaskConical,
  GitBranch,
  History,
  LayoutDashboard,
  Menu,
  Moon,
  PanelLeft,
  Search,
  Sun,
  Workflow,
} from 'lucide-react'
import '@fontsource-variable/geist/index.css'
import './style.css'
import { campaigns, events, operations, proposal, shift, files } from './data'
import { exampleHref, sampleViews, useRoute } from './routing'
import { Modal, DataState, Empty } from './ui'
import { Incident } from './Incident'
import { Execution } from './Execution'
import { Overview, Verification, Recovery, Report, Evolution } from './Views'
import { Handover, Runs, type RunSection } from './Runs'
import { EvidenceSearch } from './EvidenceSearch'
import { Payments, Releases, Workers } from './Runtime'

const pages = [
  { id: 'overview', name: 'Shift overview', icon: LayoutDashboard, component: Overview },
  { id: 'execution', name: 'Execution', icon: Workflow, component: Execution },
  { id: 'incident', name: 'Incidents', icon: CircleAlert, component: Incident },
  { id: 'verification', name: 'Verification', icon: CheckCheck, component: Verification },
  { id: 'recovery', name: 'Recovery', icon: History, component: Recovery },
  { id: 'report', name: 'Moth report', icon: BookOpen, component: Report },
  { id: 'evolution', name: 'Evolution', icon: GitBranch, component: Evolution },
  { id: 'runs', name: 'Run evidence', icon: Activity, component: Runs },
  { id: 'evidence-search', name: 'Evidence search', icon: Search, component: EvidenceSearch },
  { id: 'workers', name: 'Workers', icon: Workflow, component: Workers },
  { id: 'payments', name: 'Payments', icon: Activity, component: Payments },
]
const records = [
  ...pages.map((p) => [p.name, 'Page', p.id]),
  [shift.incident + ' · ' + shift.title, 'Incident', 'incident'],
  [shift.id + ' · ' + shift.repository + ' · ' + shift.release, 'Shift', 'overview'],
  ...campaigns.map((c) => [c.id + ' · ' + c.name, 'Campaign', 'overview?campaign=' + c.id]),
  [shift.trace + ' · Original trace', 'Trace', 'incident?event=EV-01'],
  ['W-014 · Reduced witness', 'Trace', 'incident?trace=reduced'],
  ...events.map((e) => [e.id + ' · ' + e.label, 'Event', 'incident?event=' + e.id]),
  ...operations.map((o) => [
    o.id + ' · ' + o.title + ' · ' + o.role,
    'Operation',
    'execution?op=' + o.id,
  ]),
  ...files.map((f, i) => [f.path, 'Diff', 'verification?file=' + i]),
  [shift.base + ' → ' + shift.candidate, 'Revision', 'verification'],
  [shift.checkpoint, 'Checkpoint', 'recovery'],
  [proposal.id + ' · ' + proposal.title, 'Proposal', 'evolution'],
]

function Palette({ close, example }: { close: () => void; example: boolean }) {
  const [term, setTerm] = useState('')
  const [index, setIndex] = useState(0)
  const search = term.trim().toLowerCase()
  const matches = (example ? records : records.slice(0, pages.length)).filter((row) => row.join(' ').toLowerCase().includes(search)).slice(0, 50)
  function select(i: number) {
    if (matches[i]) {
      close()
      location.hash = example ? exampleHref(matches[i][2]) : matches[i][2]
    }
  }
  return (
    <Modal close={close} label="Command palette">
      <div className="palette-search">
        <Search />
        <input
          placeholder="Search campaigns, traces, revisions…"
          aria-label="Search workspace"
          value={term}
          onChange={(e) => {
            setIndex(0)
            setTerm(e.target.value)
          }}
          role="combobox"
          aria-expanded="true"
          aria-controls="results"
          aria-autocomplete="list"
          aria-activedescendant={matches.length ? 'result-' + index : undefined}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              select(index)
            }
            if (['ArrowDown', 'ArrowUp'].includes(e.key) && matches.length) {
              e.preventDefault()
              const next = (index + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length
              setIndex(next)
              document.getElementById('result-' + next)?.scrollIntoView({ block: 'nearest' })
            }
          }}
        />
      </div>
      <div className="results" id="results" role="listbox" aria-label="Search results">
        {matches.map(([name, kind, path], i) => (
          <button
            role="option"
            aria-selected={index === i}
            tabIndex={-1}
            key={name + path}
            id={'result-' + i}
            onClick={() => select(i)}
          >
            {name}
            <small>{kind}</small>
          </button>
        ))}
      </div>
      {!matches.length && (
        <Empty>
          No matching records. Try EV-06.
          <button
            className="btn"
            onClick={() => {
              setTerm('')
              document.querySelector<HTMLInputElement>('.palette-search input')?.focus()
            }}
          >
            Clear search
          </button>
        </Empty>
      )}
    </Modal>
  )
}

function Sidebar({ close }: { close?: () => void }) {
  const { view, query } = useRoute()
  const example = query.get('example') === '1'
  const link = (id: string) => example && sampleViews.has(id) ? exampleHref(id) : '#' + id
  return (
    <aside>
      <a className="brand" href={link("overview")} onClick={close}>
        <span className="mark" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        ProofShift
      </a>
      <nav aria-label="Workbench">
        {['Workspace', 'Handover'].map((name, i) => (
          <section key={name}>
            <h2>{name}</h2>
            {pages.slice(i ? 6 : 0, i ? undefined : 5).map((p) => (
              <a
                key={p.id}
                href={link(p.id)}
                onClick={close}
                aria-current={p.id === view ? 'page' : undefined}
              >
                <p.icon />
                {p.name}
                {example && p.id === 'incident' && <span className="count">1</span>}
              </a>
            ))}
          </section>
        ))}
        <a
          href="#report"
          className="moth-link"
          aria-current={view === 'report' ? 'page' : undefined}
          onClick={close}
        >
          <svg className="moth-art" aria-hidden="true" viewBox="0 0 80 46" fill="currentColor">
            {[1, -1].map((side) => (
              <g key={side} transform={side === 1 ? '' : 'translate(80 0) scale(-1 1)'}>
                <path d="M40 22 34 9 29 6 34 14 35 18 23 11 1 7 7 18 21 23 10 22 15 29 25 29 20 34 30 39 36 34 40 41Z" />
                <path d="M10 12 24 16 32 24 23 20 18 21ZM25 32 34 28 29 34Z" fill="var(--side)" />
              </g>
            ))}
          </svg>
          <strong>
            Moth report <ArrowUpRight />
          </strong>
          <span>Shift handover</span>
        </a>
      </nav>
      <div className="profile">
        <span>AR</span>
        <div>
          <strong>Ashwath Raj</strong>
          <small>Rockerzzz</small>
        </div>
      </div>
    </aside>
  )
}

function App() {
  const { view, query } = useRoute()
  const page = pages.find((p) => p.id === view)
  const [dialog, setDialog] = useState('')
  const [collapsed, collapse] = useState(false)
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('theme') === 'dark'
    } catch {
      return false
    }
  })
  const close = () => setDialog('')
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setDialog((d) => (d === 'palette' ? '' : 'palette'))
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useEffect(() => {
    document.title = (page?.name || 'Workspace') + ' · ProofShift'
    window.scrollTo(0, 0)
    document.querySelector('main')?.focus({ preventScroll: true })
  }, [page])
  const state = query.get('state')
  const example = sampleViews.has(view) && query.get('example') === '1'
  const handover = view === 'report' && !example
  const liveRunView = !example && sampleViews.has(view) && view !== 'report' && view !== 'evolution'
  return (
    <div className={'shell' + (collapsed ? ' collapsed' : '')} data-theme={dark ? 'dark' : 'light'}>
      <a
        className="skip"
        href="#workspace"
        onClick={(e) => {
          e.preventDefault()
          document.querySelector('main')?.focus()
        }}
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="work">
        <div className="top">
          <button
            className="icon desktop"
            aria-label="Toggle sidebar"
            aria-expanded={!collapsed}
            onClick={() => collapse(!collapsed)}
          >
            <PanelLeft />
          </button>
          <button className="icon mobile" aria-label="Open navigation" onClick={() => setDialog('nav')}>
            <Menu />
          </button>
          <span className="rule" />
          <a className="repo" href={example ? exampleHref('overview') : '#overview'}>
            <GitBranch />
            {example ? shift.repository : 'ProofShift'}
          </a>
          <ChevronRight className="crumb" />
          <span className="crumb-name">{page?.name}</span>
          <div className="toolbar">
            <button
              className="search-open"
              aria-keyshortcuts="Control+k Meta+k"
              onClick={() => setDialog('palette')}
            >
              <Search />
              <span>Search</span>
              <kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd>
            </button>
            {example && <button className="demo" aria-label="Demo data options" onClick={() => setDialog('demo')}>
              <FlaskConical />
              <span>Demo data</span>
              <ChevronDown />
            </button>}
            <button
              className="icon"
              aria-label={dark ? 'Use light theme' : 'Use dark theme'}
              onClick={() => {
                try {
                  localStorage.setItem('theme', dark ? 'light' : 'dark')
                } catch {
                  /* Session-only theme when storage is blocked. */
                }
                setDark(!dark)
              }}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
          </div>
        </div>
        <main id="workspace" tabIndex={-1}>
          {example && <p className="fixture-note">Demo fixture · example records only · <a href={'#' + view}>Back to live workbench</a></p>}
          {example && state === 'stale' && (
            <div className="banner">
              <Activity />
              Stale demo snapshot · Showing the last saved evidence<a href={exampleHref(view)}>Reload</a>
            </div>
          )}
          {example && state && state !== 'stale' ? (
            <DataState state={state} />
          ) : handover ? (
            <Handover />
          ) : liveRunView ? (
            <Runs key={view} section={view as RunSection} />
          ) : view === 'evolution' && !example ? (
            <Releases />
          ) : page ? (
            <page.component interrupted={Boolean(dialog)} />
          ) : (
            <DataState state="unknown" />
          )}
        </main>
      </div>
      {dialog === 'nav' && (
        <Modal label="Navigation" drawer close={close}>
          <Sidebar close={close} />
        </Modal>
      )}
      {dialog === 'palette' && <Palette close={close} example={example} />}
      {dialog === 'demo' && (
        <Modal label="Demo data" close={close}>
          <div className="pad">
            <h2>Demo data</h2>
            <p>
              This seeded example illustrates a duplicate refund. Agent states and timestamps belong to
              the example. No sponsor services are connected.
            </p>
            <h3>Preview data states</h3>
            <div className="choices">
              {['snapshot', 'loading', 'empty', 'error', 'denied', 'stale'].map((s) => (
                <a key={s} onClick={close} href={exampleHref(view + (s === 'snapshot' ? '' : '?state=' + s))}>
                  {s}
                </a>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
