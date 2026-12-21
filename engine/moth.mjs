import { sanitized } from './redact.mjs'

const missing='Unavailable'
const hex = (s,n) => typeof s==='string' && s.length===n && /^[0-9a-f]+$/.test(s) ? s : missing
const date = text => typeof text==='string' && Number.isFinite(Date.parse(text)) ? new Date(text).toISOString() : missing
const count = n => Number.isSafeInteger(n) && n>=0 ? n : missing
const ref = e => 'events.jsonl#L'+e.line

// One allowlisted model for the UI and export. Separate reported observations
// from verified results. No event in the log means no claim in the handover.
export function summarize(run,events) {
  const rows=[]
  const add=(label,value,source)=>rows.push({label,value:String(value),reference:source})
  const recorded=run.result??{}
  const repair=run.kind==='repair'
  add('Run',run.id,'directory')
  add('Source revision',hex(run.start?.revision,40),'start.json')
  add('Release',hex(run.start?.release,64),'start.json')
  add('Started',date(run.start?.at??run.task?.createdAt),run.start?'start.json':'task.json')
  add('Closed',date(recorded.closedAt??recorded.at),'result.json')
  add('Evidence',run.integrity==='verified'?'Verified at recorded revision':run.integrity,'result.json and supporting records')
  if (recorded.status) add('Recorded outcome',/^[a-z-]{1,32}$/.test(recorded.status)?recorded.status:missing,'result.json')
  if (repair) {
    for (const [name,receipt] of Object.entries(run.edits)) {
      const file=name==='key'?'key.mjs':'retry.test.json'
      const accepted=events.find(e=>e.event==='edit.accepted' && e.detail.filename===file &&
        e.detail.hash===receipt?.hash && e.detail.attempt===receipt?.attempt)
      add(file,accepted?'Recorded acceptance · '+hex(receipt.hash,64)+' · attempt '+count(receipt.attempt):missing,
        accepted?ref(accepted)+' · '+file+'.receipt':file+'.receipt')
    }
  } else {
    add('Reported history count',count(run.progress?.checked),'progress.json')
    add('Reported campaigns',count(run.progress?.rounds),'progress.json')
    add('Qualification',run.kind==='qualification' && run.integrity==='verified'?'Verified window':'No verified window','result.json')
  }
  const messages={
    'duplicate.reproduced':e=>'Duplicate reproduced after '+count(e.explored)+' schedules',
    'hypothesis.tested':e=>['delivery','amount','order+entitlement'].includes(e.name) && ['failed','passed'].includes(e.status)?e.name+' · '+e.status:'Hypothesis tested',
    'edit.rejected':e=>'Edit rejected · attempt '+count(e.attempt),
    'worker.exit':e=>e.signal==='SIGKILL'?'Worker killed by SIGKILL':'Worker exited · code '+count(e.code),
    'omega.resume':()=> 'Omega resumed',
    'recovery.started':()=> 'Recovery started',
    'verification.passed':e=>'Recorded verifier count · '+count(e.checked),
    'campaign.completed':e=>'Recorded campaign · '+count(e.histories)+' histories',
    'batch.completed':e=>'Recorded batch count · '+count(e.checked),
    'unreadable-line':()=> 'Unreadable event. Review original.'
  }
  for (const e of events) {
    if (Object.hasOwn(messages,e.event)) add(date(e.at),messages[e.event](e.detail),ref(e))
    if (e.event==='tirion.started' && Number.isSafeInteger(e.detail.attempt) && e.detail.attempt>1) add(date(e.at),'Retry · attempt '+e.detail.attempt,ref(e))
  }
  const gates=run.gates??run.preflight
  const gateSource=repair?'main.json':run.gates?'final-gates.json':'preflight.json'
  for (const [label,g] of [['Main',repair?run.main:gates?.main],['Candidate',gates?.candidate]]) {
    const decision=['passed','failed','unverified'].includes(g?.decision)?g.decision:missing
    const scope=repair?'starting snapshot':run.gates?'final record':'preflight only'
    add(label+' Sonar',g?scope+' · recorded '+decision+' · '+hex(g.sha??g.head,40):'No linked analysis',g?gateSource:'unavailable')
  }
  add('Human review','No attributable decision available','unavailable')
  add('Next action',run.integrity!=='verified'?'Hold. Reconcile incomplete, failed or historical evidence before claiming a pass.':
    repair?'Keep the repair local pending candidate analysis and human review.':'Review the source records before publication.','operator review')
  return sanitized(rows)
}

export function markdown(run) {
  return ['# Moth handover · '+run.id,'','Persisted local records · bounded simulation. Recorded outcomes are claims from the files. Only reconciled checks are verified.','',
    ...run.moth.map(r=>'- **'+r.label+'** — '+r.value+' ('+r.reference+')'),''].join('\n')
}
