import assert from 'node:assert/strict'
import { fork } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { sealReceipt, validateReceipt } from './campaign.mjs'

const workerPath=fileURLToPath(new URL('./partition-worker.mjs',import.meta.url))
const retryLimit=3
const leaseMs=30000
const heartbeatMs=10000

function start({lease,family,part},signal,started,observed) {
  return new Promise((resolve,reject)=>{
    const child=fork(workerPath,[],{env:{},execArgv:[],stdio:['ignore','ignore','ignore','ipc']})
    let received
    let ready=false
    let lastSeen=Date.now()
    let lost
    const stop=()=>{
      lost??=new Error('Partition worker lost its lease')
      child.kill('SIGKILL')
    }
    const timer=setTimeout(stop,leaseMs)
    const heartbeat=setInterval(()=>{
      if (Date.now()-lastSeen>=heartbeatMs) stop()
    },1000)
    signal.addEventListener('abort',stop,{once:true})
    child.on('message',message=>{
      if (message?.lease!==lease || received) return stop()
      if (message.type==='ready' && !ready) {
        ready=true
        lastSeen=Date.now()
        observed('worker.registered',child.pid)
      } else if (message.type==='heartbeat' && ready) {
        lastSeen=Date.now()
        observed('worker.heartbeat',child.pid)
      } else if (message.type==='result' && ready) received=message
      else stop()
    })
    child.once('error',error=>{lost=error})
    child.once('close',code=>{
      clearTimeout(timer)
      clearInterval(heartbeat)
      signal.removeEventListener('abort',stop)
      if (lost || code!==0 || !received) reject(lost??new Error('Partition worker exited before producing a result'))
      else resolve(received.batch)
    })
    child.send({lease,family,part},error=>{if (error) stop()})
    try {
      started(child.pid)
      if (signal.aborted) stop()
    } catch(error) {
      lost=error
      stop()
    }
  })
}

export async function runPartitionPool(state,identity,family,parts,{concurrency=2,poll=()=>{},started=()=>{}}={}) {
  assert.ok(Number.isSafeInteger(concurrency) && concurrency>=1 && concurrency<=4,'Invalid worker capacity')
  assert.ok(new Set(parts).size===parts.length && parts.length<=6,'Invalid partition roster')
  const waiting=[...parts]
  const controller=new AbortController()
  const heartbeat=setInterval(()=>{
    try { poll() } catch(error) { controller.abort(error) }
  },1000)

  async function work() {
    while (waiting.length && !controller.signal.aborted) {
      const part=waiting.shift()
      const file='worker-part-'+part+'.json'
      if (state.has(file)) {
        validateReceipt(state.read(file),identity,family,part)
        continue
      }
      const attempts='worker-attempt-'+part+'.json'
      const consumed=state.has(attempts)?state.read(attempts):0
      assert.ok(Number.isSafeInteger(consumed) && consumed>=0 && consumed<retryLimit,'Worker retry budget exhausted')
      for (let attempt=consumed+1; attempt<=retryLimit; attempt++) {
        controller.signal.throwIfAborted()
        poll()
        const lease=randomUUID()
        state.save(attempts,attempt)
        let batch
        try {
          batch=await start({lease,family,part},controller.signal,pid=>{
            state.log('worker.assigned',{family,part,attempt,workerPid:pid,lease})
            started({family,part,attempt,pid,lease})
          },(event,pid)=>{
            try { state.log(event,{family,part,attempt,workerPid:pid,lease}) }
            catch(error) { controller.abort(error) }
          })
        } catch(error) {
          state.log('worker.lost',{family,part,attempt,lease})
          if (attempt===retryLimit || controller.signal.aborted) throw error
          await delay(100*2**(attempt-1),undefined,{signal:controller.signal})
          continue
        }
        poll()
        controller.signal.throwIfAborted()
        const receipt=sealReceipt(batch,identity,family,part)
        state.save(file,receipt)
        state.log('worker.verified',{family,part,attempt,lease,digest:receipt.digest})
        break
      }
    }
  }

  try {
    const lanes=Array.from({length:Math.min(concurrency,parts.length)},async()=>{
      try { await work() } catch(error) { controller.abort(error) }
    })
    await Promise.all(lanes)
    controller.signal.throwIfAborted()
    return new Map(parts.map(part=>[part,validateReceipt(state.read('worker-part-'+part+'.json'),identity,family,part)]))
  } finally { clearInterval(heartbeat) }
}
