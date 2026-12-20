export function post(ledger, request, keyFor) {
  const key = keyFor(request);
  if (ledger.has(key)) {
    return null;
  }
  const effect = {
    orderId: request.orderId,
    entitlementId: request.entitlementId,
    cents: request.cents,
    deliveryId: request.deliveryId
  };
  ledger.set(key, effect);
  return effect;
}