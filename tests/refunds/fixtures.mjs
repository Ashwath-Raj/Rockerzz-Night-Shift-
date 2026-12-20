// Synthetic inputs. Pin the expected schedule separately from its generator.
export const lostAck = {
  seed: 2,
  budget: 1,
  approved: [
    { orderId: 'order-1', entitlementId: 'A', cents: 300, capture: 1000 },
    { orderId: 'order-1', entitlementId: 'B', cents: 200, capture: 1000 },
  ],
  steps: [[0, 'lost'], [0, 'ack'], [1, 'ack']],
}

// Even identical partial amounts are distinct when entitlement IDs differ.
export const distinct = {
  approved: [
    { orderId: 'order-1', entitlementId: 'A', cents: 250, capture: 500 },
    { orderId: 'order-1', entitlementId: 'B', cents: 250, capture: 500 },
  ],
  steps: [[1, 'ack'], [0, 'ack']],
}
