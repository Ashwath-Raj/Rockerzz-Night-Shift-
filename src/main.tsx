import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import { Activity, ArrowUpRight, BookOpen, CheckCheck, ChevronDown, ChevronRight, CircleAlert, FlaskConical, GitBranch, History, LayoutDashboard, Menu, Moon, PanelLeft, Search, Sun, Workflow } from 'lucide-react'
import '@fontsource-variable/geist/index.css'
import './style.css'
import {campaigns, events, operations, proposal, shift, files} from './data'
import {useRoute} from './routing'
import {Modal, DataState, Empty} from './ui'
import {Incident} from './Incident'
import {Execution} from './Execution'
import {Overview, Verification, Recovery, Report, Evolution} from './Views'

const pages = [
  {id:'overview', name:'Shift overview', icon: LayoutDashboard, component:Overview},
  {id:'execution', name:'Execution', icon: Workflow, component:Execution},
  {id:'incident', name:'Incidents', icon: CircleAlert, component:Incident},
  {id:'verification', name:'Verification', icon: CheckCheck, component:Verification},
  {id:'recovery', name:'Recovery', icon:History, component:Recovery},
  {id:'report', name:'Moth report', icon: BookOpen, component:Report},
  {id:'evolution', name:'Evolution', icon:GitBranch, component:Evolution}
]
const records = [
  ...pages.map(p=>[p.name,'Page',p.id]),
  [shift.incident+' · '+shift.title,'Incident','incident'],
  [shift.id+' · '+shift.repository+' · '+shift.release,'Shift','overview'],
  ...campaigns.map(c=>[c.id+' · '+c.name,'Campaign','overview?campaign='+c.id]),
  [shift.trace+' · Original trace','Trace','incident?event=EV-01'],
  ['W-014 · Reduced witness','Trace','incident?trace=reduced'],
  ...events.map(e=>[e.id+' · '+e.label,'Event','incident?event='+e.id]),
  ...operations.map(o=>[o.id+' · '+o.title+' · '+o.role,'Operation','execution?op='+o.id]),
  ...files.map((f,i)=>[f.path,'Diff','verification?file='+i]),
  [shift.base+' → '+shift.candidate,'Revision','verification'],
  [shift.checkpoint,'Checkpoint','recovery'],[proposal.id+' · '+proposal.title,'Proposal','evolution']
]

function Palette({close}:{close:()=>void}) {
  const [term,setTerm] = useState('')
  const [index,setIndex] = useState(0)
  const matches = records.filter(row=>row.join(' ').toLowerCase().includes(term.trim().toLowerCase()))
  function select(i:number) {
    if(matches[i]){
      close()
      location.hash = matches[i][2]
    }
  }
  return <Modal close={close} label="Command palette">
    <div className="palette-search"><Search/>
      <input placeholder="Search campaigns, traces, revisions…" aria-label="Search workspace"
        value={term} onChange={e=>{setIndex(0);setTerm(e.target.value)}}
        role="combobox" aria-expanded="true" aria-controls="results" aria-autocomplete="list"
        aria-activedescendant={matches.length?'result-'+index:undefined}
        onKeyDown={e=>{
          if(e.key==='Enter') select(index)
          if(['ArrowDown','ArrowUp'].includes(e.key) && matches.length){
            e.preventDefault()
            const next=(index+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length
            setIndex(next)
            document.getElementById('result-'+next)?.scrollIntoView({block:'nearest'})
          }
        }}/>
    </div>
    <div className="results" id="results" role="listbox" aria-label="Search results">
      {matches.map(([name,kind,path],i)=><button role="option" aria-selected={index===i} tabIndex={-1}
        key={name+path} id={'result-'+i} onClick={()=>select(i)}>{name}<small>{kind}</small></button>)}
    </div>
    {!matches.length && <Empty>No matching records</Empty>}
  </Modal>
}

function Sidebar({close}:{close?:()=>void}) {
  const {view}=useRoute()
  return <aside>
    <a className="brand" href="#overview" onClick={close}><span className="mark" aria-hidden="true"><i/><i/><i/></span>ProofShift</a>
    <nav aria-label="Workbench">
      {['Workspace','Handover'].map((name,i)=><section key={name}>
        <h2>{name}</h2>
        {pages.slice(i?5:0,i?7:5).map(p=><a key={p.id} href={'#'+p.id} onClick={close}
          aria-current={p.id===view?'page':undefined}><p.icon/>{p.name}
          {p.id==='incident' && <span className="count">1</span>}
        </a>)}
      </section>)}
    </nav>
    <a href="#report" className="moth-link" onClick={close}>
      <div className="moth-art" role="img" aria-label="Moth">
        {['left','right'].map(side=><span className={side} key={side}><i/><b/></span>)}
      </div>
      <strong>Moth report <ArrowUpRight/></strong>
      <span>Shift handover</span>
    </a>
    <div className="profile"><span>AR</span><div><strong>Ashwath Raj</strong><small>Rockerzzz</small></div></div>
  </aside>
}

function App() {
  const {view,query}=useRoute()
  const page=pages.find(p=>p.id===view)
  const [dialog,setDialog]=useState('')
  const [collapsed,collapse]=useState(false)
  const [dark,setDark]=useState(()=>localStorage.getItem('theme')==='dark')
  const close=()=>setDialog('')
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
        e.preventDefault()
        setDialog(d=>d==='palette'?'':'palette')
      }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[])
  useEffect(()=>{
    document.title=(page?.name||'Workspace')+' · ProofShift'
    window.scrollTo(0,0)
    document.querySelector('main')?.focus({preventScroll:true})
  },[page])
  const state=query.get('state')
  return <div className={'shell'+(collapsed?' collapsed':'')} data-theme={dark?'dark':'light'}>
    <a className="skip" href="#workspace" onClick={e=>{e.preventDefault();document.querySelector('main')?.focus()}}>Skip to content</a>
    <Sidebar/>
    <div className="work">
      <div className="top">
        <button className="icon desktop" aria-label="Toggle sidebar" aria-expanded={!collapsed} onClick={()=>collapse(!collapsed)}><PanelLeft/></button>
        <button className="icon mobile" aria-label="Open navigation" onClick={()=>setDialog('nav')}><Menu/></button>
        <span className="rule"/>
        <a className="repo" href="#overview"><GitBranch/>{shift.repository}</a>
        <ChevronRight className="crumb"/>
        <span className="crumb-name">{page?.name}</span>
        <div className="toolbar">
          <button className="search-open" aria-label="Search or open commands" onClick={()=>setDialog('palette')}><Search/><span>Search</span><kbd>⌘ K</kbd></button>
          <button className="demo" aria-label="Demo data options" onClick={()=>setDialog('demo')}><FlaskConical/><span>Demo data</span><ChevronDown/></button>
          <button className="icon" aria-label={dark?'Use light theme':'Use dark theme'} onClick={()=>{
            localStorage.setItem('theme',dark?'light':'dark')
            setDark(!dark)
          }}>{dark?<Sun/>:<Moon/>}</button>
        </div>
      </div>
      <main id="workspace" tabIndex={-1}>
        {state==='stale' && <div className="banner"><Activity/>Stale demo snapshot · Showing the last saved evidence<a href={'#'+view}>Reload</a></div>}
        {state && state!=='stale' ? <DataState state={state}/> : page ? <page.component/> : <DataState state="unknown"/>}
      </main>
    </div>
    {dialog==='nav'&& <Modal label="Navigation" drawer close={close}><Sidebar close={close}/></Modal>}
    {dialog==='palette'&& <Palette close={close}/>}
    {dialog==='demo'&& <Modal label="Demo data" close={close}>
      <div className="pad"><h2>Demo data</h2><p>This seeded example illustrates a duplicate refund. Agent states and timestamps belong to the example. No sponsor services are connected.</p>
        <h3>Preview data states</h3>
        <div className="choices">{['snapshot','loading','empty','error','denied','stale'].map(s=>
          <a key={s} onClick={close} href={'#'+view+(s==='snapshot'?'':'?state='+s)}>{s}</a>)}</div>
      </div></Modal>}
  </div>
}

createRoot(document.getElementById('root')!).render(<App/>)
