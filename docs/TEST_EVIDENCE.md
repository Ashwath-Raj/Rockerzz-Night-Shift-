# Verification of the evidence milestone

The [baseline](IMPLEMENTATION_BASELINE.md) records the original main revision and its checks. Run the following from a fresh checkout of the implementation.

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm test
npm run spike:verify
npm run evidence
npm run platform:evidence -- index --public
npm run platform:evidence -- search simulated refund histories
git diff --check
```

Local execution on 23 December 2026 used Node.js 24.21.0. `npm test` passed 25 refund and 232 night tests, plus the standalone SonarQube receipt, run directory, divergence and Chromium checks. Chromium covered both themes at 320, 390, 1024 and 1440 pixels. The new browser flow rejects an incorrect token, searches the actual published archive and follows the cited report.

[Platform evidence tests](../tests/night/platform-evidence.test.mjs) passed the following cases.

- `platform evidence survives restart with revision, run and source references`
- `platform evidence preserves the current head after a failed atomic ingest`
- `platform evidence rejects interrupted and synthetic inputs outside a matching Git checkout`
- `platform evidence API fences cross-origin and unauthenticated requests`

## Saved sources used for runtime verification

| Source | Result |
| --- | --- |
| [Public qualification extract](../runs/qualification/qualification-GwFlah/README.md), `63d040775896c0d03a11699c0ae8b38454aaa537` | Reconciled 448 campaigns and 493,265,664 simulated histories. Indexed 451 nodes and 450 links. The summary cites `result.json` and campaign records cite exact lines in `events.jsonl`. |
| Private saved Gemini repair `repair-bJwyDf`, `8d54a5245db2924758a041814af9c77c31cc2d7f` | Imported the already closed, verified archive from the operator checkout. Searched evidence from both runs in one index. The repair replay cites `witness.json` and `verified.json`. The archive remains on the operator machine. |

The historical extract establishes results for its recorded revision. The local verification did not start another qualification or repair.

## Integrated branch verification

The combined checkout adds the assigned-review, rollback, separate-process worker, and Stripe sandbox boundary tests. The local run passed 25 refund and 239 night tests with zero failures or skips, plus the standalone checks and the Chromium workflows. It also verified the checked-in sponsor archive and historical qualification totals. Dependency audit reported zero known advisories.

- The [review and rollback tests](../tests/night/evolution.test.mjs) exercise signed rationale, exact source binding, foreign keys, revision requests, expiry, revocation, interrupted client retries and old-shift pins. The local CLI rehearsal admitted version 1 with lost-first, then version 2 with the earlier same-first configuration, each against its recorded approval.
- The [worker tests](../tests/night/partition-pool.test.mjs) use real processes and the independent partition oracle. Killing a process led to reassignment without duplicate partition commits. The operational rehearsal `smoke-Py66d1` at `606b5f681483d43377757331a4897eecb7426b4b` verified two partitions totalling 214,656 histories. The same SQLite index reopened with the qualification, private repair, and verified worker rehearsal on three original source revisions.
- The [sandbox integration tests](../tests/night/stripe-sandbox.test.mjs) deliver raw signed HTTP data through the official SDK. They verify replay deduplication and hold results when a signed webhook refund is absent from the provider snapshot. The provider read responses are synthetic. [Live sandbox procedure](STRIPE_SANDBOX.md)

## Submission consolidation verification

The consolidation runs 25 refund tests and 242 night tests, plus Chromium and the standalone checks. `node tests/workbench.mjs` launches an actual Omega run with deterministic local routing and two separate worker processes, indexes its verified evidence, queries Moth, and exercises browser review and release controls. A control action attempted with the read token is refused. Removing the linked worker archive from the test sandbox holds admission; restoring it permits the original signed approval to be used. The workflow advances a local configuration and then verifies a new, signed rollback admission. The Stripe snapshot in this browser test is explicitly synthetic.

Additional tests exercise typed evidence retrieval and Neo4j transaction input using a test adapter, authenticated stop commands, lease loss and worker reassignment, and refusal to expose protected operations to a cross-origin request. Reproduce with `npm test` from the repository root. The unmodified published qualification can be validated independently with `npm run evidence`.
