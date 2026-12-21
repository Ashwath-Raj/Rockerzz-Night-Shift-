import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { directory } from './files.mjs'
import { markdown } from './moth.mjs'
import { readRun } from './projection.mjs'

export function handover(id, destination, root=process.cwd()) {
  const run=readRun(id,root)
  if (!run) throw new Error('Unknown local run')
  const report=markdown(run)
  if (destination) {
    const path=resolve(destination)
    directory(dirname(path))
    mkdirSync(path,{mode:0o700})
    const options={mode:0o600,flag:'wx'}
    writeFileSync(join(path,'report.md'),report,options)
    // Export only the cited rows. Raw logs, model responses, source, local
    // paths and authorization material do not belong in a handover.
    writeFileSync(join(path,'references.json'),JSON.stringify(run.moth,null,2)+'\n',options)
  }
  return report
}

if (import.meta.main) {
  try {
    const [id,option,path,...extra]=process.argv.slice(2)
    if (!id || (option!==undefined && (option!=='--export' || !path || extra.length))) throw new Error()
    process.stdout.write(handover(id,path))
  } catch {
    console.error('Cannot read run or create export. Use node engine/handover.mjs RUN_ID [--export NEW_DIRECTORY]')
    process.exitCode=1
  }
}
