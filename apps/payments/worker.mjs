/** @import { Effect, RefundKey, Request } from '../../engine/events.ts' */
/**
 * @param {Map<string | number, Effect>} ledger
 * @param {Request} request
 * @param {RefundKey} keyFor
 */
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
