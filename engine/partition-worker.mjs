import { runBatch } from './campaign.mjs'
import { refundKey } from '../apps/payments/key.mjs'

if (import.meta.main && process.send) {
  process.once('message',({lease,family,part})=>{
    let last=0
    process.send({lease,type:'ready'})
    const batch=runBatch(refundKey,family,part,{poll(){
      const now=Date.now()
      if (now-last>=1000 && process.connected) {
        process.send({lease,type:'heartbeat'})
        last=now
      }
    }})
    process.send({lease,type:'result',batch},error=>{
      if (error) process.exitCode=1
      if (process.connected) process.disconnect()
    })
  })
  process.once('disconnect',()=>{process.exit()})
}
