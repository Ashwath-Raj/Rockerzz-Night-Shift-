# ProofShift submission readiness

The submission branch started from PR #32 at `4e0b3abfa0f9310e89e80c0ad4f437dfefcaba5e`. The original qualified archive remains tied to `63d040775896c0d03a11699c0ae8b38454aaa537`. It is available through the published Moth report and can be verified with `npm run evidence`. The small local campaign below does not qualify for the six-hour submission window.

## Run the local submission walkthrough

1. Use Git and Node.js 24.21.0. Run `npm ci --ignore-scripts`, `npx playwright install chromium`, and `npm test`. See [native Windows, WSL2 and macOS boundaries](TEAM_RUN.md).
2. Run `npm run workers -- campaign 2` on Linux, WSL2 or the macOS Linux VM. Omega runs one bounded campaign using local decision rules and real child processes. Save the printed worker rehearsal ID.
3. Run `npm run platform:evidence -- index --public` and `npm run platform:evidence -- index-worker RUN_ID`. A saved, independently verified Tirion repair can be added with `npm run platform:evidence -- index REPAIR_ID`. The repair and worker IDs refer to their respective original revisions.
4. Put distinct `PROOFSHIFT_PLATFORM_TOKEN` and `PROOFSHIFT_CONTROL_TOKEN` values in the single root `.env.local`. Generate each independently using `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`. Start with `npm run build` and `npm run platform:preview`.
5. Open [the local workbench](http://127.0.0.1:4173/#overview). Inspect Workers, search by run or evidence type, open a cited Moth handover, and follow the recorded relationships. Use [the review and rollback runbook](LOCAL_EVOLUTION.md) to bind the verified worker snapshot to a configuration candidate and sign its admission.
6. Check the PR's passing SonarQube analysis and the corresponding GitHub CI head. The Stripe sandbox view shows only records saved to its local ledger. [Synthetic verification and optional live sandbox procedure](STRIPE_SANDBOX.md)

## Acceptance by feature

| Requirement | Status | Code and check |
| --- | --- | --- |
| Overview, execution, campaigns and investigations | Implemented and tested | [Live run views](../src/Runs.tsx) use the [saved run projection](../engine/projection.mjs). Chromium covers all live routes and still exercises the explicit example replay. |
| Refund ledger, patch, verification, recovery and SonarQube receipts | Implemented and tested | [Run detail](../src/Runs.tsx) reuses independent witness replay, Tirion receipts, the real Omega checkpoint and recorded Sonar evidence. Existing regression tests hold missing or mismatched records. |
| Moth search, handover and evidence-based follow-ups | Implemented and tested | [SQLite evidence](../engine/platform/evidence-index.mjs) returns citations, typed filters and bounded related records. Browser and [graph tests](../tests/night/platform-evidence.test.mjs) check retrieval. Follow-ups are deterministic searches. |
| Review enrollment, assignment, approval, rejection, revision requests, rationale and audit | Implemented with local adapter | [Control store](../engine/evolution/control.mjs), authenticated [runtime API](../engine/platform/runtime-api.mjs) and [workbench](../src/Runtime.tsx). Reviewers sign locally. Browser tests reject the read token on mutations and import a genuine signed receipt. |
| Versioned admission, local evaluation, hold, revocation and rollback | Implemented with local adapter | [Evolution engine](../engine/evolution/) and [tests](../tests/night/evolution.test.mjs). The browser exercises admission and reviewed rollback. The evaluator admits local configuration changes. |
| Graph relationships and export | Implemented with local adapter | SQLite resolves neighbors and shared revisions. The [Neo4j adapter](../engine/platform/neo4j-adapter.mjs) imports one verified snapshot via a supplied transaction session. Tests cover the adapter boundary. Live Neo4j was unavailable. |
| Worker identity, heartbeat, leases, retry, cancellation and validated results | Implemented with local adapter | [Omega campaign](../engine/worker-campaign.mjs), [process pool](../engine/partition-pool.mjs) and [worker view](../engine/platform/worker-view.mjs). Tests execute real workers, kill and reassign a process, then test durable stop independently. Remote coordination remains out of scope for this local workflow. |
| Stripe signed webhooks and independent sandbox reconciliation | Implemented with local adapter | [Sandbox ledger](../apps/payments/sandbox/ledger.mjs), [workbench](../src/Runtime.tsx) and [tests](../tests/night/stripe-sandbox.test.mjs). Synthetic snapshots are explicitly labelled. |
| Stripe live sandbox account verification | Blocked | Requires an explicitly authorized sandbox read key and signing secret. No live or sandbox payment actions were initiated. |
| Coherent local investigation-to-release workflow | Partially implemented | Chromium exercises actual Omega/worker execution, evidence index, signed review, release admission and rollback in one workflow. The local review concerns an independently evaluated configuration candidate that binds the exact indexed Omega worker snapshot. Admission holds if that original archive is missing. A freshly generated hosted Tirion patch with a corresponding production software activation was not demonstrated. |
| Branch consolidation and reproducibility | Implemented and tested | [Branch inventory](BRANCH_CONSOLIDATION.md) and [test evidence](TEST_EVIDENCE.md) identify the inputs, tests and retained historical work. |
