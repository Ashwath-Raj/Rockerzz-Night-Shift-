// In-memory service and release fixtures. No clocks or results enter operational storage.
import archived from '../../runs/sponsor-spike/sonar-main.json' with {type:'json'}
import { gateUrl } from '../../sponsors/gate-url.mjs'
import { fingerprint } from '../../engine/identity.mjs'
import { model } from '../../engine/team.mjs'
import { profile } from '../../engine/release.mjs'
import { repository } from '../../sponsors/sonar.mjs'

export const iso = tick => new Date(tick).toISOString()
export const head = 'a'.repeat(40)
export const base = archived.sha
export function verdict(at,pr=false) {
  const main = structuredClone(archived)
  main.observedAt = iso(at)
  const key = '11223344-abcd-1234-1234-abcdef012345'
  const candidate = pr ? {...structuredClone(main),head,base,checkout:head,number:7,branch:'fix',
    analysis:{key,revision:head,date:iso(at-4000),updatedAt:iso(at-3000)},component:'component7',
    status:'OK',gateUrl:gateUrl(key),check:{...main.check,head_sha:head,id:42,
      html_url:'https://github.com/'+repository+'/runs/42',started_at:iso(at-5000),completed_at:iso(at-2000)}} : null
  return {main,candidate}
}

export function fixtureRelease(target) {
  target ??= {kind:'main'}
  const hash = 'd'.repeat(64)
  const manifest = {schema:1,target,source:{repository,commit:target.kind==='pr'?head:base,tree:'b'.repeat(40),files:hash},
    expectedMain:base,lock:hash,installed:hash,key:hash,test:hash,model:{name:model,digest:hash},
    omega:{core:'1.8.1',memory:'1.8.1',sdk:'1.8.1'},tirion:{version:'tirion 0.5.0.983+a793bae22837',sha256:hash},
    ...profile(target.kind==='smoke')}
  return {manifest,digest:fingerprint(manifest)}
}
