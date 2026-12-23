import assert from 'node:assert/strict'

export const runId=/^(?:qualification|repair|smoke)-[a-zA-Z0-9]{6}$/
export const revisionId=/^[a-f0-9]{40}$/
export const snapshotId=/^[a-f0-9]{64}$/
export const nodeId=/^[a-zA-Z0-9-]{1,80}$/
export const scopes=new Set(['verified local run','reconciled public extract','verified worker rehearsal'])
export const relatedKinds=new Set(['shared-revision','shared-failure-family','revision-lineage'])
export const terms=text=>[...new Set(text.toLowerCase().match(/[a-z0-9-]+/g)??[])]
export const searchText=(...fields)=>' '+terms(fields.join(' ')).join(' ')+' '
export const rankWeight=kind=>Number(['run','revision','ledger','review','verification','gate'].includes(kind))

export function page({limit=20,offset=0}={}) {
  assert.ok(Number.isSafeInteger(limit) && limit>=1 && limit<=20,'Invalid limit')
  assert.ok(Number.isSafeInteger(offset) && offset>=0 && offset<=1000,'Invalid offset')
  return {limit,offset}
}

export function slicePage(rows,{limit,offset}) {
  return {items:rows.slice(0,limit),nextOffset:rows.length>limit && offset+limit<=1000?offset+limit:null}
}

export function filters({run,revision,kind,worker,scope}={}) {
  if (run!==undefined) assert.match(run,runId)
  if (revision!==undefined) assert.match(revision,revisionId)
  if (kind!==undefined) assert.match(kind,nodeId)
  if (worker!==undefined) assert.match(worker,/^[1-9][0-9]{0,9}$/)
  if (scope!==undefined) assert.ok(scopes.has(scope),'Invalid evidence scope')
  return {run:run??null,revision:revision??null,kind:kind??null,scope:scope??null,workerToken:worker?' worker-'+worker+' ':null}
}

export function queryTerms(query) {
  assert.ok(typeof query==='string' && query.length<=240,'Use a query of at most 240 characters')
  const tokens=terms(query)
  assert.ok(tokens.length>=1 && tokens.length<=12,'Use between one and twelve distinct search terms')
  return tokens.map(token=>' '+token+' ')
}

export async function walk(anchor,neighbors,{depth=2,limit=10}={}) {
  page({limit})
  assert.ok(Number.isSafeInteger(depth) && depth>=1 && depth<=3,'Invalid graph depth')
  if (!anchor) return null
  const visited=new Set([anchor.id])
  const links=[]
  let frontier=[anchor]
  let calls=0
  for (let distance=1;distance<=depth && frontier.length && links.length<limit && calls<12;distance++) {
    const next=[]
    for (const from of frontier) {
      if (calls++>=12 || links.length>=limit) break
      for (const neighbor of await neighbors(from.id)) {
        if (visited.has(neighbor.id)) continue
        visited.add(neighbor.id)
        links.push({...neighbor,distance,via:from.id})
        next.push(neighbor)
        if (links.length===limit) break
      }
    }
    frontier=next
  }
  return {anchor,links}
}

export function handover(matches) {
  const records=matches.slice(0,5).map(({id,text,citation,revision,run,scope,observedAt})=>
    ({id,text,citation,revision,run,scope,observedAt}))
  return {status:records.length?'cited-records':'no-evidence',records}
}
