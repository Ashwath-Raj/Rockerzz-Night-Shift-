export function refundKey(event) {
  return JSON.stringify([event.orderId, event.entitlementId]);
}