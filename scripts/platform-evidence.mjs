import { EvidenceIndex, evidencePath } from '../engine/platform/evidence-index.mjs'
import { loadLocalEvidence, loadPublishedEvidence } from '../engine/platform/import-evidence.mjs'

function command([action,...args],root) {
  if (action==='index' && args.length===1) {
    const graph=args[0]==='--public'?loadPublishedEvidence(root):loadLocalEvidence(root,args[0])
    const index=new EvidenceIndex(evidencePath(root,true))
    try { return index.ingest(graph) } finally { index.close() }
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
  console.error('Evidence command held. Use index --public, index RUN_ID, or search TERMS. Check that the source verifies and .proofshift is private.')
  process.exitCode=1
}
