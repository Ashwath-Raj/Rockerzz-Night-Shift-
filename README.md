# ProofShift Night Crew

**What happens when a refund succeeds, but the worker crashes before it acknowledges the message?**

ProofShift is an overnight developer workflow for finding duplicate refunds, reproducing the event sequence that caused them, and preparing a repair for human review. The project is Team Rockerzzz’s entry for [NIGHT SHIFT](https://www.wemakedevs.org/hackathons/nightshift).

**Status · Local refund replay** — The simulator and independent oracle run offline. The workbench displays a separate example. The production repair workflow and overnight qualification remain pending.

In the sponsor spike, two Omega agents completed a local investigation across a forced process kill. Tirion generated and corrected a JavaScript helper without user input. [SonarQube Cloud](https://sonarcloud.io/project/overview?id=Ashwath-Raj_Rockerzz-Night-Shift) passed on main at [6e2cc82](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/156211509984). That scan counted zero new lines and flagged 10 security issues overall.

## Replay the refund regression

With Node.js 24, run the [refund tests](tests/refunds/) and print the full JSON evidence. Both commands use synthetic transactions and require no credentials.

```sh
npm run test:refunds
npm run --silent demo:refunds
```

The [fixture](tests/refunds/fixtures.mjs) pins seed `2` and one permitted fault. A 300-cent refund commits at event 4. Its acknowledgement disappears at 5, the worker restarts at 6, and a new delivery ID arrives at 7. At event 8 the [defective key](apps/payments/seed.mjs) lets A post again. The [corrected key](apps/payments/key.mjs) recognizes A and still allows the 200-cent B at event 11.

The JSON includes the schedule, per-event observations, ledger effects, and all violations. Event indexes start at zero. The separate `distinct` control posts two 250-cent entitlements in reverse order. See the [event and settlement rules](ARCHITECTURE.md#local-refund-replay).

## Check the recovery evidence

Run `npm run spike:verify` with Node 24 to check the [recorded run](runs/sponsor-spike/events.jsonl) offline. It compares the before and after checkpoints, the Omega tool journal, model requests and the generated file digest. Read the [spike guide](docs/sponsor-spike.md) to reproduce the process kill with `npm run spike:crew`. This short drill is separate from both overnight runs.

Run `npm run spike:sonar` to verify the **current remote main** against the SonarQube analysis and GitHub check. See the [saved result](runs/sponsor-spike/sonar-main.json) for the first code scan. On [PR #1](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/1), SonarQube [blocked three findings](runs/sponsor-spike/sonar-pr-failed.json). After the repair, it [passed with zero new issues](runs/sponsor-spike/sonar-pr-passed.json).

## Explore the workbench

Use Node.js 24 and npm. The preview needs no credentials.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. The incident opens at the retry. Compare the two totals, select **Reduced witness**, then open **View repair** to see why review is held. Use **Ctrl+K** or **⌘K** to search for `OP-06` and follow recovery. **Demo data** opens the data-state previews. All review choices are local and temporary.

Run `npm run build` for type checking and a production bundle. For the browser suite, install Chromium with `npx playwright install chromium` and run `npm test`. To use an existing Chrome installation instead, set `CHROME_BIN` to the executable path. The test starts its own loopback preview.

See [product context](PRODUCT.md), [visual design](DESIGN.md), [interaction details](INTERACTION_SPEC.md), [motion](MOTION_SPEC.md) and [browser acceptance](UI_ACCEPTANCE.md).

## Why the oracle checks each entitlement

An order has a 1,000-cent payment and two legitimate refunds. Refund A is 300 cents and refund B is 200 cents. The worker posts A, loses its acknowledgement, then receives A again. A check that only compares the refund total with the original payment misses the duplicate.

| Ledger result | Total refunded | Independent verdict |
| --- | ---: | --- |
| A, A, B | 800 cents | Reject the duplicate A |
| A only | 300 cents | Reject the missing B |
| A, B | 500 cents | Accept each entitlement exactly once |

The [simulator](engine/simulator.mjs) drives the [payment worker](apps/payments/worker.mjs). The [oracle](engine/oracle.mjs) compares observed postings with captured amounts and approved entitlements. A missing B becomes a violation once all deliveries are acknowledged. An unfinished history remains inconclusive unless it already violates a safety rule.

## How the crew will work

1. **Cartographer** uses SonarQube Cloud findings and changed handlers to choose a bounded investigation. Omega persists the plan and hands it to the Investigator.
2. **Investigator** replays legal event sequences, confirms a failure in clean state and reduces the trace while preserving the same business error.
3. **Tirion** receives the trace and a restricted edit scope. It writes the proposed repair and regression test.
4. **Independent verification** checks the original and reduced traces, rejects a deliberately wrong fix and confirms the new test fails when the repair is removed. The candidate must pass SonarQube Cloud analysis for its exact revision before it becomes review-ready.
5. **Moth** prepares a morning report linking the ledger, test results, checkpoint and review candidate. Proposed changes to the crew’s own behavior stay pending. Developers control merges and activation.

## Delivery priorities

| Priority | Component | Required demonstration |
| --- | --- | --- |
| P0 | Deterministic simulator and business oracle | Reproduce a duplicate refund |
| P0 | Omega orchestration | Show real role handoffs and persistent progress |
| P0 | Tirion integration | Generate a repair and regression test |
| P0 | Independent verifier | Reject a deliberately incorrect repair |
| P0 | SonarQube Cloud | Analyze the correct candidate revision |
| P0 | Recovery controller | Resume without repeating completed operations |
| P1 | Moth | Deliver an evidence-backed morning report |
| P1 | Evolution proposals | Suggest a change and leave it inactive |
| P2 | GraphRAG and live workbench extensions | Deferred beyond the hackathon |

## Two overnight runs

**First, prove the integrations.** Before building the simulator, demonstrate a headless Tirion edit, a real Omega workflow that persists and resumes, and a usable SonarQube Cloud verdict for this repository.

| Run | Start condition | Evidence |
| --- | --- | --- |
| Qualification | Start as soon as the P0 workflow is stable. P1 and P2 work can wait | At least six consecutive hours of unattended work, timestamped events, distinct completed batches and intact original logs |
| Recovery | Start a separate overnight campaign with its own run ID and state directory | Kill the worker during verification, resume from its checkpoint, compare operation receipts and show subsequent work completing |

Each run will have its own evidence under `runs/`. The recovery test will use the same state across its own restart. The qualification logs will be preserved separately.

## Design documents

- [Technical audit and schedule](docs/deadline-audit.md) — feasibility, responsibilities, risks and acceptance tests.
- [System architecture](ARCHITECTURE.md) — agent roles, execution flow, evidence and longer-term design.
- [Developer-controlled evolution](docs/001-developer-controlled-evolution.md) — proposed approval and release protocol.
- [Design index](docs/design-index.md) — engineering concepts and deferred experiments.

## Team

**Rockerzzz** · Ashwath Raj and Udbhav Sai Karthik Metla

Codex assisted with planning, architecture review, documentation, the frontend preview, integration harness and tests. Tirion authored and corrected [the divergence helper](sponsors/divergence.mjs) and [the gate decision](sponsors/decision.mjs). Runtime repair of a refund service is still pending.

[MIT license](LICENSE)
