# ProofShift Night Crew

**What happens when a refund succeeds, but the worker crashes before it acknowledges the message?**

ProofShift is an overnight developer workflow for finding duplicate refunds, reproducing the event sequence that caused them, and preparing a repair for human review. The project is Team Rockerzzz’s entry for [NIGHT SHIFT](https://www.wemakedevs.org/hackathons/nightshift).

**Status · Planning** — This repository contains the design and acceptance criteria. Implementation, sponsor integration results, execution logs and the SonarQube Cloud verdict are pending.

## The failure we want to catch

An order has a 1,000-cent payment and two legitimate refunds. Refund A is 300 cents and refund B is 200 cents. The worker posts A, loses its acknowledgement, then receives A again. A check that only compares the refund total with the original payment misses the duplicate.

| Ledger result | Total refunded | Independent verdict |
| --- | ---: | --- |
| A, A, B | 800 cents | Reject the duplicate A |
| A only | 300 cents | Reject the missing B |
| A, B | 500 cents | Accept each entitlement exactly once |

The planned simulator will replay these histories against an owned sample service. The verifier will check each entitlement even when a retry arrives with a different message ID. These are example outcomes for a seeded scenario.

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
| P2 | GraphRAG and advanced workbench | Deferred beyond the hackathon |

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

Codex assisted with planning, architecture review and documentation. Tirion is the planned primary coding agent for development and runtime repairs.

[MIT license](LICENSE)
