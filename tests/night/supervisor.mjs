// Disposable Linux process tree for the ownership test. No operational paths.
import { fork } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { withRun, workerIO } from '../../engine/runs.mjs'

const [mode,base]=process.argv.slice(2)
if (mode==='worker') {
  const timer=setInterval(()=>{
    if (existsSync(join(base,'finish'))) {
      clearInterval(timer)
      writeFileSync(join(base,'done'),'done')
      process.exit(0)
    }
  },20)
  setTimeout(()=>process.exit(1),15000).unref()
  process.send('ready')
} else {
  await withRun(base,{mode:'repair'},(_root,_id,_resumed,fd)=>new Promise(()=>{
    const worker=fork(import.meta.filename,['worker',base],{stdio:workerIO(fd)})
    worker.once('message',()=>process.kill(process.pid,'SIGKILL'))
  }))
}
