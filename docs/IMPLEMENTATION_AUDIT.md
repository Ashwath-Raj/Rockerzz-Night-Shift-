# ProofShift implementation audit

The current release provides bounded refund simulation, a checkpointed Omega workflow, isolated Tirion edits, independent replay, revision-bound SonarQube checks and a read-only workbench. A developer can review an inactive improvement proposal. Review evidence and activation authority are separate.

## Current release

| Area | Implementation and evidence | Remaining verification |
| --- | --- | --- |
| Refund contract | The [simulator](../engine/simulator.mjs) and [oracle](../engine/oracle.mjs) enforce the per-entitlement ledger invariant. [Refund tests](../tests/refunds/) cover acknowledgement loss, retry, reordering and legitimate partial refunds. | Production payment integration is outside the simulator. |
| Agent work | [Omega](../engine/team.mjs) dispatches narrow roles and restores checkpoints. [Tirion](../sponsors/tirion.mjs) edits the repair and regression in an isolated directory. The [live rehearsal](../REPORT.md#separate-evidence-for-code-generation-and-recovery) exercised both. | The rehearsal establishes one successful hosted run. |
| Workbench and provenance | [Run evidence](../src/Runs.tsx) shows verified edits, workflow steps, recovery and the recomputed before-and-after ledger for the saved witness. [Projection tests](../tests/night/projection.test.mjs) cover mismatches and withheld evidence. | An interrupted or unverifiable repair has no verified ledger. |
| Quality and review | The [review engine](../engine/review.mjs) checks candidate bytes and exact cloud analysis identity. Its CLI supplies live main and open-PR evidence. Human approval and merge stages are exercised with [fixtures](../tests/night/review.test.mjs). | The CLI does not establish a live human decision or merge record. |
| Qualification and cross-platform setup | [Closure tests](../tests/night/closure.test.mjs), [recovery tests](../tests/night/recovery.test.mjs), the [published run](../runs/qualification/qualification-GwFlah/README.md) and the [CI matrix](../.github/workflows/) cover different layers. | Physical WSL2 and Lima runs require host evidence. CI compatibility tests cover a subset. |
| Submission | The [public criteria matrix](FINAL_SUBMISSION_CHECKLIST.md#public-submission-criteria) lists the evidence and checks. | The portal requires sign-in to inspect actual fields. The owner confirms registration, feedback and the final video link. |

## ADR 001

| Section | Present | Required before production activation |
| --- | --- | --- |
| Integration and activation | Exact revision and candidate byte checks, separate review stages and inactive proposals. | Trusted live merge and review records, enforced protected source policy and an admission service. |
| Frozen release and artifact identity | Run manifests pin repo, commit, tree, dependencies, tools, model and execution settings. Recovery checks the same manifest. | A release bundle covering all enabled capability and policy components, a durable artifact store and a trusted builder. |
| Isolated evaluation | Bounded independent verification of the local repair, including negative controls. | A protected holdout corpus, authenticated evaluator, paired comparison budgets and durable reservation records. |
| Human decision and signed receipt | The workbench has local review controls. | The designated human identity issuer, environment reviewer allowlist, protected signing key and revocation policy. |
| Atomic activation and recovery | Local locks, checkpoint and receipt reconciliation. | A release database with transactional pointer advancement, decision consumption, audit events and shift admission. Test concurrency and crash recovery against the chosen store. |
| Emergency controls | Persistent operator stop for individual repairs and qualification holds for power or integrity failures. | A protected administration interface, live restrictions across workers, credential revocation and external-effect reconciliation. |
| Acceptance tests | Current suite covers local checkpoint, provenance, review and gate behavior. | End-to-end tests for the production components above, including forged approvals, stale candidates, races and restart. |

GraphRAG, multi-host persistence, a deployed production control plane and autonomous release publication are separate capabilities. Implementing them requires a deployment target and real authority and data sources. The existing local verifier and its fixtures cannot supply those inputs.

## Document map

| Files | How to read them |
| --- | --- |
| [README](../README.md), [documentation index](README.md), [report](../REPORT.md) | Current entry points, evidence scope and results. |
| [Configuration](CONFIGURATION.md), [operator guide](TEAM_RUN.md), [qualification protocol](qualification.md), [recording guide](RECORDING.md), [Windows reproduction](WINDOWS_WSL2_REPRODUCTION.md), [Windows acceptance](WINDOWS_TEAMMATE_VALIDATION.md), [submission checklist](FINAL_SUBMISSION_CHECKLIST.md) | Commands and acceptance checks. Acceptance forms require evidence from the relevant host or account. |
| [Architecture](design/ARCHITECTURE.md), [ADR 001](design/001-developer-controlled-evolution.md), [design index](design/design-index.md) | Current components and proposed production capabilities. Design options and research vocabulary do not indicate deployed features. |
| [Product](design/PRODUCT.md), [visual design](design/DESIGN.md), [interaction](design/INTERACTION_SPEC.md), [motion](design/MOTION_SPEC.md), [browser acceptance](design/UI_ACCEPTANCE.md) | Workbench design and dated test results. Fixture replays and verified operational runs have separate views. |
| [Historical documents](history/), [sponsor spike](sponsor-spike.md), [prior launch decision](../runs/launch/50c9442.md), [recovery drill](../runs/milestone/README.md), [qualification history](../runs/qualification/README.md), [qualified extract](../runs/qualification/qualification-GwFlah/README.md) | Preserve the commands, decisions and measurements with their dates and revisions. Consult the current runbooks for a fresh run. |
