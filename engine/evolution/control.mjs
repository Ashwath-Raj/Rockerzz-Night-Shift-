import assert from 'node:assert/strict'
import { createPublicKey } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { canonical, fingerprint } from '../identity.mjs'
import { checkedSignature, configuration, digest, exact, identifier, keyId, validateDecision } from './contracts.mjs'

import { compare, evaluatorIdentity, family, protocol, rollbackProtocol } from './evaluate.mjs'

const schema = `
  CREATE TABLE IF NOT EXISTS controls (id INTEGER PRIMARY KEY CHECK(id=1),
    repository TEXT NOT NULL, environment TEXT NOT NULL, head TEXT NOT NULL, holdout TEXT NOT NULL,
    paused INTEGER NOT NULL DEFAULT 0, generation INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS releases (digest TEXT PRIMARY KEY, body TEXT NOT NULL,
    version INTEGER UNIQUE);
  CREATE TABLE IF NOT EXISTS reviewers (id TEXT PRIMARY KEY, key TEXT NOT NULL UNIQUE,
    enabled INTEGER NOT NULL DEFAULT 1);
  CREATE TABLE IF NOT EXISTS evaluations (digest TEXT PRIMARY KEY, family TEXT NOT NULL,
    holdout TEXT NOT NULL, state TEXT NOT NULL, result TEXT);
  CREATE TABLE IF NOT EXISTS decisions (id TEXT PRIMARY KEY, candidate TEXT NOT NULL,
    outcome TEXT NOT NULL, envelope TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS review_requests (
    id TEXT PRIMARY KEY, candidate TEXT NOT NULL UNIQUE REFERENCES releases(digest),
    reviewer TEXT NOT NULL REFERENCES reviewers(id), generation INTEGER NOT NULL,
    opened_at INTEGER NOT NULL, expires_at INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS decisions_by_candidate ON decisions(candidate);
  CREATE TABLE IF NOT EXISTS shifts (id TEXT PRIMARY KEY, release TEXT NOT NULL REFERENCES releases(digest),
    decision TEXT UNIQUE REFERENCES decisions(id), receipt TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY, event TEXT NOT NULL, body TEXT NOT NULL);
`

export class EvolutionStore {
  #db
  #now
  #verifyEvidence

  constructor(file, now = Date.now, {readOnly=false,verifyEvidence}={}) {
    this.#db = new DatabaseSync(file,{readOnly,timeout:5000})
    this.#now = now
    this.#verifyEvidence = verifyEvidence
    if (!readOnly) {
      try {
        this.#db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;')
        this.#db.exec(schema)
      } catch (error) {
        this.close()
        throw error
      }
    }
  }

  close() { this.#db.close() }
  #get(sql, ...params) { return this.#db.prepare(sql).get(...params) }
  #run(sql, ...params) { return this.#db.prepare(sql).run(...params) }

  #transaction(work) {
    this.#db.exec('BEGIN IMMEDIATE')
    try {
      const value = work()
      this.#db.exec('COMMIT')
      return value
    } catch (error) {
      this.#db.exec('ROLLBACK')
      throw error
    }
  }

  #audit(event, body) {
    this.#run('INSERT INTO audit(event,body) VALUES (?,?)', event, canonical({at:this.#now(), ...body}))
  }

  #controls() {
    const controls = this.#get('SELECT * FROM controls WHERE id=1')
    assert.ok(controls, 'Local release store is uninitialized')
    return controls
  }

  #release(id) {
    assert.match(id, digest)
    const record = this.#get('SELECT * FROM releases WHERE digest=?', id)
    assert.ok(record, 'Release missing')
    const body = JSON.parse(record.body)
    assert.equal(fingerprint(body), id, 'Release bytes changed')
    return {body, version:record.version}
  }

  initialize({repository, environment, source, config, reviewer, publicKey, holdout}) {
    return this.#transaction(() => {
      for (const id of [repository,environment,reviewer]) assert.match(id, identifier)
      assert.match(source, /^[a-f0-9]{40}$/)
      assert.match(holdout,digest)
      assert.match(environment, /^local(?:-[\w-]+)?$/, 'Only local environments are supported')
      assert.ok(!this.#get('SELECT id FROM controls'), 'Local store already initialized')
      const body = {schema:1, repository, environment, source, config:configuration(config)}
      const head = fingerprint(body)
      const key = createPublicKey(publicKey)
      keyId(key)
      this.#run('INSERT INTO releases(digest,body,version) VALUES (?,?,0)', head, canonical(body))
      this.#run('INSERT INTO controls(id,repository,environment,head,holdout) VALUES (1,?,?,?,?)', repository, environment, head, holdout)
      this.#run('INSERT INTO reviewers(id,key) VALUES (?,?)', reviewer, key.export({type:'spki',format:'pem'}))
      this.#audit('initialized', {head, reviewer})
      return head
    })
  }

  status() {
    const {repository,environment,head,paused,generation} = this.#controls()
    const {body,version} = this.#release(head)
    return {repository,environment,head,paused:!!paused,generation,version,config:body.config}
  }

  audit() {
    this.#controls()
    return this.#db.prepare('SELECT id,event,body FROM audit ORDER BY id DESC LIMIT 100')
      .all().reverse().map(row=>({id:row.id,event:row.event,...JSON.parse(row.body)}))
  }

  dashboard() {
    this.#db.exec('BEGIN')
    try {
      const status=this.status()
      const reviewers=this.#db.prepare('SELECT id,enabled FROM reviewers ORDER BY id LIMIT 100').all()
      const releases=this.#db.prepare('SELECT digest FROM releases ORDER BY rowid DESC LIMIT 100').all().map(({digest:id})=>{
        const {body,version}=this.#release(id)
        const {proposal,parent,source,evaluation,rollback,config,support}=body
        return {id,version,proposal,parent,source,evaluation,rollback,config,support}
      })
      const decisions=this.#db.prepare('SELECT envelope FROM decisions ORDER BY rowid DESC LIMIT 100')
        .all().map(({envelope})=>JSON.parse(envelope))
      const result={status,reviewers,releases,queue:this.reviewQueue(),decisions,audit:this.audit()}
      this.#db.exec('COMMIT')
      return result
    } catch (error) {
      this.#db.exec('ROLLBACK')
      throw error
    }
  }

  evaluateRollback({proposal,target,source},holdout) {
    const {head,repository,environment}=this.#controls()
    const prior=this.#release(target)
    const payload={schema:1,proposal,family,repository,environment,parent:head,source,
      config:prior.body.config,holdout:fingerprint(holdout),evaluator:evaluatorIdentity(),
      protocol:rollbackProtocol,rollback:target}
    return this.evaluate(payload,holdout)
  }

  #rollbackTarget(payload,head) {
    const historical=this.#release(payload.rollback)
    const current=this.#release(head)
    assert.ok(historical.version!==null && historical.version<current.version,'Rollback requires a prior activated release')
    assert.deepEqual([historical.body.repository,historical.body.environment,historical.body.source],
      [payload.repository,payload.environment,payload.source],'Rollback target scope does not match')
    assert.deepEqual(historical.body.config,payload.config,'Rollback configuration differs from its target')
    assert.notDeepEqual(current.body.config,payload.config,'Rollback would keep the active configuration')
  }

  // Claim before execution. Three distinct payloads share each family budget.
  reserve(payload) {
    const rollback=payload.protocol===rollbackProtocol
    const fields=['schema','proposal','family','repository','environment','parent','source','config','holdout','protocol','evaluator']
    if (rollback) fields.push('rollback')
    if (Object.hasOwn(payload,'support')) fields.push('support')
    exact(payload,fields)
    if (Object.hasOwn(payload,'support')) this.#support(payload)
    for (const field of ['proposal','family','protocol']) assert.match(payload[field], identifier)
    for (const field of ['parent','holdout','evaluator']) assert.match(payload[field], digest)
    assert.equal(payload.schema, 1)
    assert.equal(payload.family, family)
    assert.ok(rollback || payload.protocol===protocol,'Unknown evaluation protocol')
    configuration(payload.config)
    const id = fingerprint(payload)
    return this.#transaction(() => {
      const {head,repository,environment,paused,holdout} = this.#controls()
      assert.equal(payload.holdout,holdout,'Holdout is not pinned by local administration')
      assert.equal(paused, 0, 'Local operations paused')
      assert.deepEqual([payload.parent,payload.repository,payload.environment], [head,repository,environment])
      assert.equal(payload.source, this.#release(head).body.source, 'Configuration proposals must reuse the active source')
      if (rollback) this.#rollbackTarget(payload,head)
      const prior = this.#get('SELECT state FROM evaluations WHERE digest=?', id)
      if (prior) return {id,state:prior.state}
      const {n} = this.#get('SELECT count(*) AS n FROM evaluations WHERE family=? AND holdout=?', payload.family, payload.holdout)
      assert.ok(n<3, 'Evaluation budget exhausted')
      this.#run("INSERT INTO evaluations(digest,family,holdout,state) VALUES (?,?,?,'reserved')", id,payload.family,payload.holdout)
      this.#audit('evaluation.reserved', {id})
      return {id,state:'reserved'}
    })
  }

  evaluate(payload, holdout) {
    const slot=this.reserve(payload)
    if (slot.state!=='reserved') {
      const record=this.#get('SELECT result FROM evaluations WHERE digest=?',slot.id)
      const evidence=JSON.parse(record.result)
      return {...this.#candidate(payload,evidence),cases:evidence.cases}
    }
    const baseline=this.#release(payload.parent).body.config
    let evidence
    try {
      evidence=compare(payload,holdout,baseline)
    } catch (error) {
      // A failed comparison consumes its reservation without retaining private input.
      const failure={payload:slot.id,holdout:payload.holdout,evaluator:payload.evaluator,status:'held',cases:[]}
      this.#finish(payload,failure)
      throw error
    }
    return {...this.#finish(payload,evidence),cases:evidence.cases}
  }

  #finish(payload, evaluation) {
    return this.#transaction(() => {
      const id = fingerprint(payload)
      assert.equal(evaluation.payload, id)
      assert.equal(evaluation.holdout, payload.holdout)
      assert.equal(evaluation.evaluator, payload.evaluator)
      assert.ok(['passed','held'].includes(evaluation.status))
      const record = this.#get('SELECT state,result FROM evaluations WHERE digest=?', id)
      assert.ok(record, 'Evaluation slot is missing')
      if (record.state !== 'reserved') {
        assert.equal(record.result, canonical(evaluation), 'Evaluation already sealed')
        return this.#candidate(payload,evaluation)
      }
      this.#run('UPDATE evaluations SET state=?,result=? WHERE digest=?', evaluation.status,canonical(evaluation),id)
      const result = this.#candidate(payload,evaluation)
      if (result.candidate) this.#run('INSERT INTO releases(digest,body) VALUES (?,?)', result.candidate,canonical(result.body))
      this.#audit('evaluation.completed', {id,status:evaluation.status,candidate:result.candidate})
      return result
    })
  }

  #candidate(payload,evaluation) {
    if (evaluation.status!=='passed') return {candidate:null,status:evaluation.status}
    const body = {...payload, evaluation:fingerprint(evaluation)}
    return {candidate:fingerprint(body),body,status:evaluation.status}
  }

  addReviewer(id,publicKey) {
    assert.match(id,identifier)
    const key=createPublicKey(publicKey)
    const identity=keyId(key)
    const pem=key.export({type:'spki',format:'pem'})
    return this.#transaction(() => {
      this.#controls()
      const prior=this.#get('SELECT key,enabled FROM reviewers WHERE id=?',id)
      if (prior) {
        assert.ok(prior.enabled && prior.key===pem,'Reviewer is revoked or has a different key')
        return {id,keyId:identity}
      }
      this.#run('INSERT INTO reviewers(id,key) VALUES (?,?)',id,pem)
      this.#audit('reviewer.enrolled',{id,keyId:identity})
      return {id,keyId:identity}
    })
  }

  requestReview({id,candidate,reviewer}) {
    assert.match(id,identifier)
    assert.match(reviewer,identifier)
    return this.#transaction(() => {
      const prior=this.#get('SELECT * FROM review_requests WHERE id=?',id)
      if (prior) {
        assert.deepEqual([prior.candidate,prior.reviewer],[candidate,reviewer],'Conflicting review request ID')
        return prior
      }
      const {head,generation,paused}=this.#controls()
      const {body,version}=this.#reviewable(candidate)
      assert.equal(paused,0,'Local operations paused')
      assert.equal(version,null,'Candidate already activated')
      assert.equal(body.parent,head,'Stale candidate parent')
      assert.ok(this.#get('SELECT id FROM reviewers WHERE id=? AND enabled=1',reviewer),'Reviewer not authorized')
      assert.ok(!this.#get('SELECT id FROM decisions WHERE candidate=?',candidate),'Candidate already has a decision')
      const opened=this.#now()
      const expires=opened+86400000
      this.#run('INSERT INTO review_requests VALUES (?,?,?,?,?,?)',id,candidate,reviewer,generation,opened,expires)
      this.#audit('review.requested',{id,candidate,reviewer,source:body.source})
      return this.#get('SELECT * FROM review_requests WHERE id=?',id)
    })
  }

  reviewQueue({after=''}={}) {
    if (after) assert.match(after,identifier)
    const {head,generation,paused}=this.#controls()
    const rows=this.#db.prepare(`
      SELECT q.*,u.enabled,r.version,d.envelope FROM review_requests q
      JOIN reviewers u ON u.id=q.reviewer
      JOIN releases r ON r.digest=q.candidate
      LEFT JOIN decisions d ON d.rowid=(SELECT last.rowid FROM decisions last
        WHERE last.candidate=q.candidate ORDER BY last.rowid DESC LIMIT 1)
      WHERE q.id>? ORDER BY q.id LIMIT 100
    `).all(after)
    return rows.map(({enabled,version,envelope,...request})=>{
      const {body:{parent,source,evaluation,rollback}}=this.#release(request.candidate)
      const decision=envelope?JSON.parse(envelope).payload:null
      const now=this.#now()
      const eligible=version===null && !paused && enabled===1 && generation===request.generation &&
        head===parent && now<request.expires_at
      return {...request,source,parent,evaluation,rollback:rollback??null,decision,
        state:version!==null?'activated':(decision?.outcome??'pending'),
        canAdmit:eligible && decision?.outcome==='approve' && now<decision.expiresAt,
        canDecide:eligible && !['revise','reject'].includes(decision?.outcome)}
    })
  }

  decisionInput({candidate,reviewer,id,outcome,rationale}) {
    const {body,version}=this.#release(candidate)
    assert.equal(version,null,'Candidate already activated')
    const {repository,environment,generation}=this.#controls()
    const issuedAt=this.#now()
    const request=this.#get('SELECT * FROM review_requests WHERE candidate=?',candidate)
    const common={id,reviewer,repository,environment,candidate,parent:body.parent,evaluation:body.evaluation,
      outcome,issuedAt,expiresAt:issuedAt+900000,generation}
    if (!request) {
      assert.ok(!body.rollback && !body.support,'Rollback or linked candidate requires an assigned review request')
      assert.equal(rationale,undefined,'Open a review request before attaching rationale')
      return validateDecision({type:'proofshift.local.decision.v1',...common},issuedAt)
    }
    assert.equal(request.reviewer,reviewer,'Request assigned to another reviewer')
    return validateDecision({type:'proofshift.local.decision.v2',...common,request:request.id,
      source:body.source,rationale,expiresAt:Math.min(common.expiresAt,request.expires_at)},issuedAt)
  }

  #support({source,support}) {
    exact(support,['run','snapshot','mode'])
    assert.match(support.run,/^smoke-[A-Za-z0-9]{6}$/)
    assert.match(support.snapshot,digest)
    assert.ok(this.#verifyEvidence,'Worker evidence verifier is not configured')
    assert.deepEqual(this.#verifyEvidence(support,source),support,'Worker evidence no longer matches')
  }

  #reviewable(candidate) {
    const {body,version}=this.#release(candidate)
    const {evaluation,...sealed}=body
    if (Object.hasOwn(body,'support')) this.#support(body)
    const record=this.#get("SELECT result FROM evaluations WHERE digest=? AND state='passed'",fingerprint(sealed))
    assert.ok(record && fingerprint(JSON.parse(record.result))===evaluation,'Evaluation evidence is missing or changed')
    return {body,version}
  }

  #validate(envelope) {
    const now = this.#now()
    const payload = validateDecision(envelope.payload,now)
    const {head,repository,environment,generation,paused} = this.#controls()
    assert.equal(paused, 0, 'Local operations paused')
    assert.deepEqual([payload.repository,payload.environment,payload.generation,payload.parent],
      [repository,environment,generation,head], 'Stale approval or parent')
    const reviewer = this.#get('SELECT * FROM reviewers WHERE id=? AND enabled=1',payload.reviewer)
    assert.ok(reviewer,'Reviewer not authorized')
    checkedSignature(envelope,createPublicKey(reviewer.key))
    const {body,version} = this.#reviewable(payload.candidate)
    assert.equal(version,null,'Candidate already activated')
    assert.deepEqual([body.evaluation,body.parent],[payload.evaluation,payload.parent])
    const request=this.#get('SELECT * FROM review_requests WHERE candidate=?',payload.candidate)
    if (request) {
      assert.equal(payload.type,'proofshift.local.decision.v2','Queued review requires signed rationale')
      assert.deepEqual([payload.request,payload.reviewer,payload.generation,payload.source],
        [request.id,request.reviewer,request.generation,body.source],'Review assignment or source changed')
      assert.ok(payload.issuedAt>=request.opened_at && payload.expiresAt<=request.expires_at && now<request.expires_at,
        'Review request expired or outside its validity window')
    } else {
      assert.ok(!body.rollback && !body.support,'Rollback or linked candidate requires an assigned review request')
      assert.equal(payload.type,'proofshift.local.decision.v1','Review request is missing')
    }
    if (body.support) assert.equal(payload.type,'proofshift.local.decision.v2','Linked candidates require an assigned review')
    if (body.rollback) this.#rollbackTarget(body,head)
    return payload
  }

  decide(envelope) {
    return this.#transaction(() => {
      const prior = this.#get('SELECT envelope FROM decisions WHERE id=?',envelope.payload.id)
      if (prior) {
        assert.equal(prior.envelope,canonical(envelope),'Conflicting decision ID')
        return envelope.payload.id
      }
      const p = this.#validate(envelope)
      const priorOutcome=this.#get("SELECT id FROM decisions WHERE candidate=? AND outcome IN ('reject','revise')",p.candidate)
      assert.ok(!priorOutcome,'Candidate was rejected or needs revision. Submit a new proposal.')
      if (p.request && p.outcome==='approve') {
        assert.ok(!this.#get("SELECT id FROM decisions WHERE candidate=? AND outcome='approve' AND json_extract(envelope,'$.payload.expiresAt')>?",
          p.candidate,this.#now()),'An active approval already exists')
      }
      this.#run('INSERT INTO decisions(id,candidate,outcome,envelope) VALUES (?,?,?,?)',
        p.id,p.candidate,p.outcome,canonical(envelope))
      this.#audit('decision.recorded', {id:p.id,candidate:p.candidate,outcome:p.outcome,request:p.request??null})
      return p.id
    })
  }

  admit(shift, decision = null, {queuedOnly=false}={}) {
    assert.match(shift,identifier)
    return this.#transaction(() => {
      const prior = this.#get('SELECT receipt,decision FROM shifts WHERE id=?',shift)
      if (prior) {
        assert.equal(prior.decision,decision,'Conflicting shift ID')
        return JSON.parse(prior.receipt)
      }
      if (decision) assert.ok(!this.#get('SELECT id FROM shifts WHERE decision=?',decision),'Decision already consumed')
      const controls = this.#controls()
      assert.equal(controls.paused,0,'Local operations paused')
      let release = controls.head
      let version = this.#release(release).version
      if (decision) {
        const row = this.#get("SELECT envelope FROM decisions WHERE id=? AND outcome='approve'",decision)
        assert.ok(row,'Approval missing')
        const p = this.#validate(JSON.parse(row.envelope))
        if (queuedOnly) assert.equal(p.type,'proofshift.local.decision.v2','Approval must belong to an assigned review')
        assert.ok(!this.#get("SELECT id FROM decisions WHERE candidate=? AND outcome IN ('reject','revise')",p.candidate),
          'Candidate was rejected or needs revision')
        release = p.candidate
        version++
        assert.equal(this.#run('UPDATE releases SET version=? WHERE digest=? AND version IS NULL',version,release).changes,1)
        assert.equal(this.#run('UPDATE controls SET head=? WHERE id=1 AND head=?',release,p.parent).changes,1)
      }
      const receipt = {shift,decision,release,version,at:this.#now()}
      this.#run('INSERT INTO shifts(id,release,decision,receipt) VALUES (?,?,?,?)',shift,release,decision,canonical(receipt))
      this.#audit('shift.admitted',receipt)
      return receipt
    })
  }

  resume(shift) {
    assert.equal(this.#controls().paused,0,'Local operations paused')
    const record = this.#get('SELECT receipt,release FROM shifts WHERE id=?',shift)
    assert.ok(record,'Unknown shift')
    const {body}=this.#release(record.release)
    return {...JSON.parse(record.receipt), config:body.config, source:body.source}
  }

  restrict(action, reviewer) {
    return this.#transaction(() => {
      this.#controls()
      if (action==='revoke') {
        assert.equal(this.#run('UPDATE reviewers SET enabled=0 WHERE id=? AND enabled=1',reviewer).changes,1)
        this.#run('UPDATE controls SET generation=generation+1 WHERE id=1')
      } else {
        assert.ok(['pause','clear-pause'].includes(action))
        this.#run('UPDATE controls SET paused=?,generation=generation+1 WHERE id=1',Number(action==='pause'))
      }
      this.#audit('restriction.changed',{action,reviewer:reviewer??null})
      return this.status()
    })
  }
}
