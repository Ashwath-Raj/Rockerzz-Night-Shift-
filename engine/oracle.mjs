// The contract is defined by the approvals. No delivery identifiers or worker
// keys enter the comparison, and a pending payment may still settle later.
export function checkLedger(approved, effects, settled) {
  const matched = new Set()
  for (const effect of effects) {
    const approval = approved.find(row => row.orderId === effect.orderId &&
      row.entitlementId === effect.entitlementId)
    if (!approval) return 'unapproved'
    if (matched.has(approval)) return 'duplicate'
    if (effect.cents !== approval.cents) return 'amount'
    matched.add(approval)
  }
  return settled && matched.size !== approved.length ? 'missing' : null
}
