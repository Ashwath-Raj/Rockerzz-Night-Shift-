import { EvidenceIndex, evidencePath } from '../engine/platform/evidence-index.mjs'
import { loadLocalEvidence, loadPublishedEvidence, loadWorkerEvidence } from '../engine/platform/import-evidence.mjs'

function ingest(root,graph) {
  const index=new EvidenceIndex(evidencePath(root,true))
  try { return index.ingest(graph) } finally { index.close() }
}

function command([action,...args],root) {
  if (action==='index-worker' && args.length===1) {
    return ingest(root,loadWorkerEvidence(root,args[0]))
  }
  if (action==='index' && args.length===1) {
    const graph=args[0]==='--public'?loadPublishedEvidence(root):loadLocalEvidence(root,args[0])
    return ingest(root,graph)
  }
  if (action==='search' && args.length) {
    const path=evidencePath(root)
    if (!path) throw new Error('No index')
    const index=new EvidenceIndex(path,{readOnly:true})
    try { return index.search(args.join(' ')) } finally { index.close() }
  }
  throw new Error('Unsupported action')
}

process.umask(0o077)
try {
  console.log(JSON.stringify(command(process.argv.slice(2),process.cwd()),null,2))
} catch {
  console.error('Evidence command held. Use index --public, index RUN_ID, index-worker RUN_ID, or search TERMS. Check that the source verifies and .proofshift is private.')
  process.exitCode=1
}
