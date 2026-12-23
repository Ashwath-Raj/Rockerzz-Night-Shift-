import assert from 'node:assert/strict'

// Bounded, synthetic reference models for the inventory and delivery cases in
// the architecture notes. These models do not join the refund qualifier.
const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,47}$/
const checkId = id => assert.match(id,idPattern)
const amount = n => assert.ok(Number.isSafeInteger(n) && n>0 && n<=1000,'Invalid quantity')

function assertSteps(steps, allowed) {
  assert.ok(Array.isArray(steps) && steps.length>0 && steps.length<=64,'Replay must be bounded')
  for (const step of steps) {
    assert.ok(step && typeof step==='object' && !Array.isArray(step))
    assert.ok(allowed.includes(step.action),'Unexpected replay action')
  }
}

// Compare terminal reservation invariants to observed stock movement. A late
// confirmation is permitted input, even when it has no legal business effect.
export function inventoryReplay(capacity, steps, retainCancelled = false) {
  amount(capacity)
  assertSteps(steps, ['reserve','fulfill','cancel','confirm'])
  let available=capacity
  const orders=new Map()
  const rows=[]
  for (const step of steps) {
    checkId(step.order)
    let order=orders.get(step.order)
    if (step.action==='reserve') {
      assert.ok(!order,'Repeated reservation')
      amount(step.units)
      assert.ok(step.units<=available,'Insufficient stock')
      order={requested:step.units,reserved:step.units,fulfilled:0,cancelled:false}
      available-=step.units
      orders.set(step.order,order)
    } else {
      assert.ok(order,'Reservation missing')
      if (step.action==='fulfill') {
        amount(step.units)
        assert.ok(!order.cancelled && step.units<=order.reserved,'Invalid fulfillment')
        order.reserved-=step.units
        order.fulfilled+=step.units
      }
      if (step.action==='cancel' && !order.cancelled) {
        order.cancelled=true
        if (!retainCancelled) {
          available+=order.reserved
          order.reserved=0
        }
      }
      // Confirmations observe the order. They never reopen a cancellation.
    }
    const balances=Array.from(orders.entries(),([id,value])=>({id,...value}))
    const reserved=balances.reduce((n,value)=>n+value.reserved,0)
    const fulfilled=balances.reduce((n,value)=>n+value.fulfilled,0)
    const issues=[]
    if (available<0 || capacity!==available+reserved+fulfilled) issues.push('stock-conservation')
    if (balances.some(value=>value.reserved<0 || value.fulfilled>value.requested)) issues.push('reservation-bounds')
    if (balances.some(value=>value.cancelled && value.reserved!==0)) issues.push('terminal-reservation')
    rows.push({action:step.action,available,balances,issues})
  }
  return {rows,passed:rows.every(row=>!row.issues.length)}
}

// Every emitted delivery is linked to its logical transition and transport ID.
// Accepted effects survive a restart, while unacknowledged transport may retry.
export function deliveryReplay(steps, distinguishTransport = false) {
  assertSteps(steps,['deliver','emit','restart','ack'])
  let generation=1
  const pending=new Map()
  const acknowledged=new Set()
  const logical=new Map()
  const effects=new Map()
  const rows=[]
  for (const {action,transition,delivery,value} of steps) {
    if (action==='restart') {
      generation++
      pending.clear()
    } else {
      checkId(delivery)
      if (action==='deliver') {
        checkId(transition)
        amount(value)
        assert.ok(!acknowledged.has(delivery) && !pending.has(delivery),'Delivery already observed')
        if (logical.has(transition)) assert.equal(logical.get(transition),value,'Conflicting transition values')
        logical.set(transition,value)
        pending.set(delivery,{transition,value})
      } else {
        const item=pending.get(delivery)
        assert.ok(item,'Delivery is not pending')
        if (action==='emit') {
          const key=distinguishTransport ? delivery : item.transition
          if (!effects.has(key)) effects.set(key,{...item,delivery})
        } else {
          assert.ok(Array.from(effects.values()).some(effect=>effect.transition===item.transition),'Cannot acknowledge before emit')
          pending.delete(delivery)
          acknowledged.add(delivery)
        }
      }
    }
    rows.push({action,generation,acknowledged:acknowledged.size,effects:Array.from(effects.values())})
  }
  const observed=Array.from(effects.values())
  const issues=Array.from(logical).flatMap(([transition,value])=>{
    const matched=observed.filter(effect=>effect.transition===transition)
    if (matched.length>1) return ['duplicate-outbox']
    if (!matched.length) return ['missing-outbox']
    return matched[0].value!==value ? ['conflicting-outbox'] : []
  })
  return {rows,issues,passed:issues.length===0}
}

export const inventoryFixture = Object.freeze([
  {action:'reserve',order:'order-1',units:8},
  {action:'fulfill',order:'order-1',units:3},
  {action:'cancel',order:'order-1'},
  {action:'confirm',order:'order-1'},
])

export const deliveryFixture = Object.freeze([
  {action:'deliver',transition:'shipment',delivery:'d1',value:2},
  {action:'emit',delivery:'d1'},
  {action:'restart'},
  {action:'deliver',transition:'shipment',delivery:'d2',value:2},
  {action:'emit',delivery:'d2'},
  {action:'ack',delivery:'d2'},
])

if (import.meta.main) {
  console.log(JSON.stringify({
    inventory:{defective:inventoryReplay(10,inventoryFixture,true),fixed:inventoryReplay(10,inventoryFixture)},
    delivery:{defective:deliveryReplay(deliveryFixture,true),fixed:deliveryReplay(deliveryFixture)},
  },null,2))
}
