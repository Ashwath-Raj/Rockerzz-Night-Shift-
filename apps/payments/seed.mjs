/**
 * This intentionally models the mistake of deduplicating by transport delivery instead of logical entitlement.
 */
export function refundKey(event) {
  return event.deliveryId;
}