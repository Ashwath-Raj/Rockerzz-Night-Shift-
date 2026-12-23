import { runBatch } from './campaign.mjs'
import { refundKey } from '../apps/payments/key.mjs'

if (import.meta.main && process.send) {
  process.once('message',({lease,family,part})=>{
    const batch=runBatch(refundKey,family,part)
    process.send({lease,batch},error=>{
      if (error) process.exitCode=1
      if (process.connected) process.disconnect()
    })
  })
  process.once('disconnect',()=>{process.exit()})
}
