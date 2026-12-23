import assert from 'node:assert/strict'
import { canonical } from '../identity.mjs'
import { EvidenceIndex, evidencePath } from './evidence-index.mjs'
import { loadWorkerEvidence } from './import-evidence.mjs'
import { omegaWorkerMode } from '../worker-campaign.mjs'

export function workerEvidenceFor(root,{run,snapshot},source) {
  const path=evidencePath(root)
  assert.ok(path,'Index the worker campaign before requesting evaluation')
  const index=new EvidenceIndex(path,{readOnly:true})
  try {
    const saved=index.snapshot(snapshot)
    assert.ok(saved,'Worker evidence snapshot is missing')
    const graph=loadWorkerEvidence(root,run)
    assert.equal(graph.revision,source,'Worker and candidate revisions differ')
    assert.ok(graph.nodes.some(node=>node.id==='omega-campaign' && node.type==='campaign'),'An Omega worker campaign is required')
    assert.equal(canonical(saved.graph),canonical(graph),'Worker archive no longer matches its indexed snapshot')
    return {run,snapshot,mode:omegaWorkerMode}
  } finally { index.close() }
}
