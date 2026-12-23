# Reconcile refunds in a Stripe sandbox

This workflow accepts Stripe sandbox events and compares a read-only provider snapshot with pre-authorized internal entitlements. It exposes no charge or refund creation route. Use a dedicated Stripe sandbox and keep its test key and webhook signing secret in the ignored root `.env.local`. [Stripe sandbox documentation](https://docs.stripe.com/testing-use-cases) · [Stripe webhook verification](https://docs.stripe.com/events/manage-webhook-endpoints#signature-errors)

## Test the boundary locally

```sh
npm ci --ignore-scripts
node --test tests/night/stripe-sandbox.test.mjs
```

The webhook test uses the Stripe SDK to generate a synthetic signature over the raw payload, then sends it over HTTP. It proves authentication, replay deduplication and refusal of live-mode events. The provider snapshot tests use an explicitly synthetic adapter. They cover partial refunds, a failed refund, a dispute, an extra refund, and incorrect amounts with the same total. [Stripe Refund fields](https://docs.stripe.com/api/refunds/object)

## Verify against your authorized sandbox

Set `STRIPE_SANDBOX_KEY` to a sandbox read credential. Configure `STRIPE_SANDBOX_WEBHOOK_SECRET` for the dedicated webhook endpoint or your Stripe CLI sandbox forwarding session. Start the local receiver and subscribe to `refund.created`, `refund.updated` and `refund.failed`.

```sh
npm run payments:sandbox -- listen
```

The sink is `http://127.0.0.1:4242/stripe/sandbox`. Use the Stripe CLI with your sandbox account if you want to forward signed deliveries locally. [Stripe event setup](https://docs.stripe.com/events/set-up-events)

Separately, prepare a private JSON document from your internal approvals. On Unix use owner-only permissions. Replace the illustrative charge and refund references with the real identifiers of existing sandbox objects.

```json
{
  "charge": "ch_Example123456",
  "order": "sample-order",
  "currency": "usd",
  "capture": 500,
  "approved": [
    {"entitlement": "return-A", "cents": 300, "refund": "re_ExampleFirst"},
    {"entitlement": "return-B", "cents": 100, "refund": "re_ExampleSecond"}
  ]
}
```

```sh
npm run payments:sandbox -- reconcile PATH_TO_PRIVATE_PLAN
npm run payments:sandbox -- status
```

Review the result digest, status and oracle reasons. The local ledger stores deduplicated webhook observations and content-addressed snapshot results. Webhook observations record delivery. A known webhook refund missing from the provider snapshot holds the result. The read-side reconciliation checks the capture and refund totals against a separate approval plan and ProofShift's existing oracle. A disputed, failed, canceled, missing or unexpected refund holds the reconciliation. The implementation checks a bounded snapshot of up to 100 refunds and holds when the provider indicates additional pages.

No authorized Stripe sandbox account or key was available for live verification in this implementation pass. Production routing, payment initiation and provider-side cancellation remain outside this local workflow.
