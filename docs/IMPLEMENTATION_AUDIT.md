# ProofShift implementation audit

The current release provides bounded refund simulation, a checkpointed Omega workflow, isolated Tirion edits, independent replay, revision-bound SonarQube checks and a read-only workbench. A developer can review an inactive improvement proposal. Review evidence and activation authority are separate. The [local evolution runbook](LOCAL_EVOLUTION.md) covers the isolated configuration release store.

## Current release

| Area | Implementation and evidence | Remaining verification |
| --- | --- | --- |
| Refund contract | The [simulator](../engine/simulator.mjs) and [oracle](../engine/oracle.mjs) enforce the per-entitlement ledger invariant. [Refund tests](../tests/refunds/) cover acknowledgement loss, retry, reordering and legitimate partial refunds. | Production payment integration is outside the simulator. |
| Inventory and delivery | `npm run demo:contracts` replays cancellation after partial fulfillment and outbox redelivery after restart. [Contract tests](../tests/night/contract-replays.test.mjs) check a failed and repaired case for each model. | The automatic repair and overnight qualification remain refund-specific. |
| Agent work | [Omega](../engine/team.mjs) dispatches narrow roles and restores checkpoints. [Tirion](../sponsors/tirion.mjs) edits the repair and regression in an isolated directory. The [live rehearsal](../REPORT.md#separate-evidence-for-code-generation-and-recovery) exercised both. | The rehearsal establishes one successful hosted run. |
| Workbench and provenance | [Run evidence](../src/Runs.tsx) shows verified edits, workflow steps, recovery and the recomputed before-and-after ledger for the saved witness. [Projection tests](../tests/night/projection.test.mjs) cover mismatches and withheld evidence. | An interrupted or unverifiable repair has no verified ledger. |
| Quality and review | The [review engine](../engine/review.mjs) checks candidate bytes and exact cloud analysis identity. Its CLI supplies live main and open-PR evidence. Human approval and merge stages are exercised with [fixtures](../tests/night/review.test.mjs). | The CLI does not establish a live human decision or merge record. |
| Qualification and cross-platform setup | [Closure tests](../tests/night/closure.test.mjs), [recovery tests](../tests/night/recovery.test.mjs), the [published run](../runs/qualification/qualification-GwFlah/README.md) and the [CI matrix](../.github/workflows/) cover different layers. | Physical WSL2 and Lima runs require host evidence. CI compatibility tests cover a subset. |
| Submission | The [public criteria matrix](FINAL_SUBMISSION_CHECKLIST.md#public-submission-criteria) lists the evidence and checks. | The portal requires sign-in to inspect actual fields. The owner confirms registration, feedback and the final video link. |

## ADR 001

| Section | Present | Required before production activation |
| --- | --- | --- |
| Integration and activation | Exact revision and candidate byte checks, separate review stages and inactive proposals. The local store activates a signed configuration change at the next admission. | Trusted live merge and review records, enforced protected source policy and integration with deployed workers. |
| Frozen release and artifact identity | Run manifests pin repo, commit, tree, dependencies, tools, model and execution settings. The local store hashes canonical configuration releases, including the evaluator and its result, and checks the bytes when reading them. | Artifact storage and a trusted builder for a deployed multi-component release. |
| Isolated evaluation | Local paired refund-search evaluation uses a pinned owner-only holdout file, fixed mandatory checks, a shared exploration budget and durable reservations. | Independently curated holdout families and a separately authenticated evaluator service. |
| Human decision and signed receipt | Local Ed25519 decision receipts bind the reviewer, parent, candidate and evaluation. The store enforces the local allowlist, expiry, rejection and revocation. | A shared human identity issuer and protected service-managed signing keys. |
| Atomic activation and recovery | SQLite commits release advancement, decision consumption, admission and audit together. Tests cover concurrent admissions, duplicate requests and recovery of the original shift pin. | Deploy-grade disaster recovery, separately staged artifact storage and integration with the normal runner. |
| Emergency controls | Individual repair stops and qualification holds. Local release admission and search honor administrator pause and reviewer revocation. | Centralized live restrictions across workers, provider credential revocation and external-effect reconciliation. |
| Acceptance tests | Current suite covers local checkpoint, provenance, review and gate behavior. | End-to-end tests for the production components above, including forged approvals, stale candidates, races and restart. |

Run `npm run evidence:search -- RUN_ID duplicate refund` to query the local evidence graph. Results cite exact event lines or verified evidence files, and every match is scoped to the run's revision. A missing match returns an empty list. Corpus indexing, embedding search, natural-language retrieval across runs and a multi-host GraphRAG service remain proposed. The local release store does not deploy a shared authority plane or publish externally.

## Document map

| Files | How to read them |
| --- | --- |
| [README](../README.md), [documentation index](README.md), [report](../REPORT.md) | Current entry points, evidence scope and results. |
| [Configuration](CONFIGURATION.md), [operator guide](TEAM_RUN.md), [qualification protocol](qualification.md), [recording guide](RECORDING.md), [Windows reproduction](WINDOWS_WSL2_REPRODUCTION.md), [Windows acceptance](WINDOWS_TEAMMATE_VALIDATION.md), [submission checklist](FINAL_SUBMISSION_CHECKLIST.md) | Commands and acceptance checks. Acceptance forms require evidence from the relevant host or account. |
| [Architecture](design/ARCHITECTURE.md), [ADR 001](design/001-developer-controlled-evolution.md), [design index](design/design-index.md) | Current components and proposed production capabilities. Design options and research vocabulary do not indicate deployed features. |
| [Product](design/PRODUCT.md), [visual design](design/DESIGN.md), [interaction](design/INTERACTION_SPEC.md), [motion](design/MOTION_SPEC.md), [browser acceptance](design/UI_ACCEPTANCE.md) | Workbench design and dated test results. Fixture replays and verified operational runs have separate views. |
| [Historical documents](history/), [sponsor spike](sponsor-spike.md), [prior launch decision](../runs/launch/50c9442.md), [recovery drill](../runs/milestone/README.md), [qualification history](../runs/qualification/README.md), [qualified extract](../runs/qualification/qualification-GwFlah/README.md) | Preserve the commands, decisions and measurements with their dates and revisions. Consult the current runbooks for a fresh run. |
