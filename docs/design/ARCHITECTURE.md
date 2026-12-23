# ProofShift Night Crew

**Architecture proposal · Rockerzzz · NIGHT SHIFT · December 17–23, 2026**

**Implementation snapshot, December 20.** The [project state](../history/STATE.md) lists measured results and the [delivery plan](../history/PLAN.md) tracks open work. The [technical audit](../history/deadline-audit.md) preserves the original scope and risk assessment. The local replay and repair sections below describe working code. The larger deployment and release protocol remain proposals.

ProofShift spends the night finding event sequences that break an order service, reducing each failure to a reproducible history and preparing a verified repair. Moth is the shift lead developers meet. Its morning handover answers three questions.

1. **What happened?** Replay the smallest confirmed witness found within the budget. Compare business effects on the original and candidate revisions.
2. **What can I review?** Inspect the Tirion patch, independent tests and SonarQube verdict for that commit.
3. **What should change tomorrow?** Compare the active skill with a proposed revision. Inspect the exact diff, cases it helps, cases it hurts and resource cost. Every change requires an explicit developer decision.

The [evolution decision record](001-developer-controlled-evolution.md) proposes approval authority. The [design index](design-index.md) maps both terminology lists to these sections, experiments and background concepts.

## 1. System boundaries

The current system runs an owned JavaScript [payment worker](../../apps/payments/worker.mjs) against an in-memory ledger. [TypeScript events](../../engine/events.ts) define the delivery grammar. The [file store](../../engine/store.mjs) writes JSON snapshots and JSONL events for the surrounding workflow. Inventory, an outbox, SQLite, and the review and release services in the diagram are longer-term designs.

```mermaid
flowchart LR
    D[Developer] -->|questions| M[Moth and workbench]
    D -->|approve or reject| R[Protected review service]
    R -->|signed decision| A[Release publisher]
    A -->|atomic admission and version pin| O[Omega supervisor]
    D -->|emergency restrictions| K[Live controls]
    K --> O
    K --> A
    S[SonarQube Cloud] -->|issues and coverage| O
    O -->|bounded jobs| W[Replay workers]
    O -->|scoped edit| T[Tirion workspace]
    W --> E[(Evidence and checkpoints)]
    T -->|candidate| V[Independent verification]
    V -->|scan via CI| S
    S -->|analysis verdict| V
    V --> E
    O <-->|resume and commit| E
    E -->|read only| M
    V -->|verified candidate| G[Review queue]
    D -->|developer merge| G
    G -->|reverify merged revision| B[Release builder]
    B --> X[Isolated evaluation]
    E -->|approved evaluation inputs| X
    X -->|sealed candidate and evidence| R
```

| Plane | Responsibility | Acceptance evidence |
| --- | --- | --- |
| Control | Validate identities, release versions, live restrictions, capabilities and budgets outside the model | Separate merge, human decision and publication records with a frozen shift manifest |
| Planning and orchestration | Omega owns handoffs, timers, independent queues, checkpoints and retries | Reconstructible sequence of node transitions |
| Execution | Disposable processes run the fixture, replay, trusted checks and Tirion with scoped inputs | Distinct generation and verification receipts |
| Data | One writer records transitions and artifact references. Projections serve questions and evaluation | A rebuilt view yields the same case status and evidence IDs |
| Presentation | A read-only workbench API assembles the timeline and citations. Review links lead to a separate authenticated surface | A chat message cannot advance a release |

The model gateway, policy engine, registries and retrieval pipeline start as modules. Split processes where trust, failure containment or accounting requires it. Revisit distributed scheduling when queue and saturation measurements reveal a bottleneck.

## 2. Agent topology and skill contracts

Omega supervises four working roles. Moth reads their evidence and explains the shift. Cartographer also runs the retrospective. Agents exchange immutable references through a shared case record and addressed handoffs.

| Role | Skills and decisions | Typed output | Capability boundary |
| --- | --- | --- | --- |
| Cartographer | Map changed handlers to contracts, rank risks from Sonar findings, decompose campaigns and propose improvements after misses | Campaign plan or improvement hypothesis | Propose jobs within the approved registry |
| Investigator | Explore legal schedules, reproduce and group failures, reduce witnesses, challenge proposed repairs | Original and reduced schedules, assertion, effects and evidence IDs | Run an approved simulator within budget |
| Repair | Assemble context, delegate every edit to headless Tirion and request a bounded revision | Base and candidate commits, diff, invocation receipt and intended test | Write declared paths in an isolated checkout |
| Verifier | Inspect scope, independent replays, CI and cloud analysis. Return actionable rejection evidence | Per-check status, revision, reason and resource usage | Run trusted checks. Controller computes readiness |
| Moth | Explain waits, retrieve past cases, narrate divergence and assemble the handover | Cited answer or missing-evidence response | Read authorized projections. Developers own approval and merge |

**Skill manifest.** Register each skill with owner, version, input and output schemas, tools, model and prompt references, permitted data, deadline, resource limits, retry class, side effects and required evaluations. Grant only capabilities permitted by both the pinned release and current administrative controls. Changing tools, prompts or thresholds creates a review proposal. Trust roots, reviewer policy and runner privileges stay under protected developer administration.

**Handoff.** Carry schema version, shift, campaign, case, attempt, parent event, sender, recipient, task type, source revision, release, artifact references, expected result, scope, remaining budget, deadline, trace ID and operation key. Validate issuer, scope, schema and revision before dispatch. Quarantine incompatible handoffs and duplicate keys with different contents. Valid duplicates resolve to existing receipts.

**Interoperability.** Begin with typed local tools for issue lookup, repository reads, replay, reduction and evidence search. A remote adapter must negotiate schemas, authenticate its identity and intersect capabilities with local policy. Newly discovered endpoints start disabled. Evaluate MCP for portable read-only evidence tools when a second client needs them.

## 3. Workflow and state

The topology defines who communicates. The orchestration graph controls loops across attempts. Each attempt has an acyclic dependency graph. The state machine guards transitions. The knowledge graph records claims and provenance.

```mermaid
flowchart TD
    F[Pin release and base] --> P[Compile campaign]
    P --> B[Fan out legal schedule batches]
    B --> D[Reproduce and group failures]
    D -->|confirmed| L[Reduce witness]
    D -->|exhausted or uncertain| H[Report bounds or hold]
    L --> T[Tirion candidate]
    T --> S[Enforce scope]
    S --> C[Trusted build and suite]
    S --> I[Original and reduced traces]
    S --> N[Corpus and nearby schedules]
    S --> X[Remove fix and test again]
    C --> J{All mandatory checks pass?}
    I --> J
    N --> J
    X --> J
    J -->|yes| Q[Cloud analysis for candidate]
    J -->|no| A[Record rejection]
    Q -->|verified pass| PR[Ready for developer review]
    Q -->|failed| A
    Q -->|unresolved| H
    A -->|budget and actionable feedback| New[Create next attempt]
    A -->|otherwise| H
```

**Campaign language.** A declarative campaign names the repository revision, contracts, approved event grammar, fault points, seeds, depth, schedules, resource limits and stop conditions. Compile it into a versioned plan of typed nodes, dependencies and permitted edges. Check reachability, schemas, acyclicity within each attempt, finite retries, capability bounds and mandatory verification on every publication path. Store the plan digest with the checkpoint. Runtime routing can select an approved edge or instantiate a bounded batch.

| Transition | Guard | Stored result |
| --- | --- | --- |
| Admitted → Exploring | Dependencies available and budget reserved | Plan, seed, frontier and release |
| Exploring → Reproduced | Fresh replay confirms a named violation | Source revision, trace, effects and oracle version |
| Exploring → Exhausted | Bound reached or time reserved for verification | Counts, unexplored combinations and stopping reason |
| Reproduced → Reduced → Repairing | Reduction preserves failure and prerequisites | Witness pair and exact edit scope |
| Repairing → Verifying | Valid candidate committed and invocation reconciled | Commit, scope verdict and receipt |
| Verifying → Waiting for Sonar | All mandatory local checks pass | Check IDs, CI run and scan task when available |
| Waiting for Sonar → Review ready | Matching analysis passes and head is current | Analysis ID, head and review link |
| Active → Waiting, Held or Superseded | Delay, exhausted budget, ambiguous effect, stale source or permanent failure | Reason, resume point and next wake time |

A shift contains campaigns, campaigns contain cases and cases contain immutable attempts. One candidate revision may follow an actionable failure. A transient retry of the same operation has a separate cap. Review of an improvement runs independently, so unanswered proposals cannot stall the night.

## 4. Search, reasoning and repair

### Local refund replay

The implemented refund slice runs in one process with a fresh in-memory ledger per replay. [Event validation](../../engine/events.ts) checks the complete schedule before execution. Each order has one capture. Approvals reserve positive integer cents within that capture. An entitlement is unique within its order. A delivery ID belongs to one entitlement and may recur on a retry.

1. [`simulate(events, keyFor)`](../../engine/simulator.mjs) accepts `capture`, `approve`, `deliver`, `commit`, `ack`, `lost` and `restart`. Different entitlements may interleave. A delivery must commit before acknowledgement or loss. Loss enables another delivery with the same or a fresh ID. Restart requeues every unacknowledged attempt and restores the committed ledger and keys in a new worker generation.
2. Each event advances virtual time by one index. A commit calls the existing [worker](../../apps/payments/worker.mjs) and records the appended row, if any. The [oracle](../../engine/oracle.mjs) independently matches each effect to its delivery and approval, recomputes per-order totals and reports safety violations at the offending event. Missing posts are checked at the end of a nonempty, fully acknowledged set of approvals. Pending work without a safety violation is inconclusive.
3. `replay(history, keyFor)` expands compact campaign steps into these events. Its `trace` retains attempt ticks for existing witnesses. Its `events` expose the full timeline. Compact faults include a restart after loss with a new ID (`lost`), loss with the same ID (`same`), or interruption before commit (`crash`). Explicit schedules can model loss without restart.

`seededHistory(approved, seed, budget)` samples the existing bounded grammar using an unsigned 32-bit seed. It supports one to four entitlements and at most one fault per entitlement. Explicit schedules allow repeated faults. The [regression demo](../../README.md#refund-replay) records both the seed and budget. Totals beyond JavaScript's safe integer range appear as exact decimal strings in failure evidence. Recovery is simulated in memory. This slice makes no external calls or disk durability claims.

### Local search, repair and recovery

The [repair supervisor](../../engine/repair.mjs) starts an Omega workflow with the sequence `plan → search → diagnose → repair → verify`. The Cartographer prioritizes a fault. [Search](../../engine/witness.mjs) enumerates compact schedules, confirms a duplicate on a fresh ledger and removes unnecessary approval slots while preserving the reason and business identity. The Investigator proposes a key. A deterministic probe tests that proposal and alternatives before Tirion writes the key and regression case.

The supervisor saves edit intents, validated results and hashes in a private run directory. [Verification](../../engine/verification.mjs) checks the candidate against the original and reduced witnesses, controls, an incorrect key and a reverted repair. The [recorded drill](../../runs/milestone/README.md) interrupted this step after both edits. A new process resumed verification from the saved checkpoint and completed another batch. A crash during an unresolved edit still requires reconciliation.

The [campaign runner](../../engine/night.mjs) is a separate path. It selects partitions of [shared, split and boundary fixtures](../../engine/campaign.mjs) and checks the key already in the checkout. The [frontier](../../engine/frontier.mjs) checks receipt identity, coordinates, complete schedule coverage and explicit pass status before committing a round, including on checkpoint restore. The [release manifest](../../engine/release.mjs) and cloud checks bind an isolated attempt to a revision. Smoke ends after two rounds. Only a fresh uninterrupted qualification can earn time credit. The [protocol](../qualification.md) details storage and recovery limits.

### Target search and repair

Run `npm run demo:contracts` for the bounded [inventory and delivery replays](../../engine/contract-replays.mjs). They compare the defective and repaired traces for cancellation and outbox redelivery. They are local reference cases alongside the refund workflow.

**Illustrative witness.** A payment is captured. Cancellation creates one entitlement. The refund commits. Its acknowledgement disappears. Delivery repeats. An affected service records a second refund. The correct service recognizes the entitlement even if the delivery ID changes. The workbench compares ledger effects after each step. Label seeded failures explicitly.

| Contract | Exploration | Independent oracle |
| --- | --- | --- |
| Inventory | Reserve, partially fulfill, cancel and deliver late confirmation | Once settled, a terminal cancellation retains zero outstanding reservations |
| Refund | Partial refunds, duplicate messages and new IDs for the same entitlement | Each entitlement posts at most once. Total refunds stay within captured integer cents. Valid distinct entitlements still post |
| Delivery | Restart after commit, drop acknowledgements, delay or reorder enabled deliveries | Replay preserves business effects and one outbox effect per logical transition |

Use a pure reference model derived from approved contracts. Compare state and effects. Check safety properties after each transition and terminal conditions only at the declared settling point. A legitimate rejection can satisfy the contract. Failure to settle within bounds is inconclusive.

1. Generate a bounded breadth-first frontier from the event grammar, virtual clock and permitted faults. Preserve causal prerequisites. Deduplicate only when future-relevant state, pending deliveries, timers, deduplication records, oracle state and fault budget are equivalent. Retain both paths when uncertain.
2. Guarantee a baseline for every selected contract. Rank remaining work by changed handlers, live Sonar evidence, approved prior witnesses and novel transitions. Reserve time for verification. Record the scheduling factors and competing hypotheses.
3. Reproduce in clean state. Group by contract, responsible handler and normalized effect signature. Keep alternate witnesses. Delete chunks and simplify delays while preserving validity and the same failure. Report the smallest trace found within budget.
4. Test hypotheses by changing one permitted factor, such as preserving the acknowledgement. Retain confirming and contradicting outcomes. Let the simulator evaluate the model's suggestions.
5. Require original and reduced traces to fail on the base and pass on the candidate. Revert the fix in a disposable copy and require the new test to fail at its intended assertion. For a hypothetical mutation that survives CI, submit a test-only patch and show that it catches the identical mutation. Discard mutants after evaluation.

A later search trial can compare novelty ranking with bounded tree search on identical seeds. Require a gain in distinct confirmed failures per worker-minute and preserve mandatory scenarios before proposing adoption.

## 5. Evidence, memory and GraphRAG

Store typed nodes and edges with repository, source revision, valid time, observation time, producing event, schema and access scope. Materialize relationships from validated receipts. Label inferred connections as hypotheses. Use distinct identifiers for an entitlement and its deliveries.

```mermaid
flowchart LR
    H[Handler] -->|consumes| E[Event type]
    T[Trace] -->|delivers| E
    T -->|violates| I[Invariant]
    R[Replay] -->|executes| T
    R -->|on| V[Revision]
    P[Patch] -->|produces| V
    A[Analysis] -->|evaluates| V
    C[Case] -->|supported by| R
    U[Upgrade proposal] -->|motivated by| C
    U -->|compared on| D[Evaluation set]
    B[Developer decision] -->|binds| U
```

**Ingest.** Combine pinned contracts and code with incremental execution events and validated cloud receipts. Normalize names, timestamps and currencies. Check parent references and required fields. Resolve entities by stable ID and retain source offsets. Quarantine contradictions. Rebuild projections from ordered events. Reconcile counts, missing links and lag. Backfill a new index generation separately and switch after comparison with source.

**Remember.** Working memory holds the frontier and active context. Episodic memory holds incident histories. Semantic memory contains approved contracts and entity relationships. Procedural memory contains released skills, prompts and policies. Conversation state holds case and follow-up references. Consolidate duplicate reports while retaining source events. Expire derived caches according to scope. A new witness can be replayed within its own case. Promotion into a future regression or few-shot set requires approval.

**Answer.** For “Why was the refund fix held, and has this happened before?” split current status from historical similarity.

1. Resolve the current case, permissions and head. Read authoritative status from its projection. Traverse case → replay → revision ← analysis. Reject older successful results as proof of current status.
2. Search permitted history by invariant, handler and effect. Start with exact IDs, graph traversal and lexical ranking. If paraphrase recall warrants it, combine BM25 with cosine-ranked embeddings using reciprocal rank fusion. Preserve branch, revision, index generation and source labels.
3. Retrieve the parent contract and a narrow window around each hit. Rerank by authority, revision fit and effect match. Allow one bounded query rewrite for a weak result. Declare missing or contradictory evidence.
4. Assemble an answer with trace steps, receipt IDs and observation time. Validate each reference. Cache retrieval by access scope, revision, query and index generation. Read live approval and gate status afresh.

Compare exact lookup, lexical search, graph expansion and hybrid ranking on labelled questions containing similar stale cases. Trial a cross-encoder or approximate index only after measuring recall, latency and corpus size. Pin embedding and chunking versions per generation.

## 6. Context and inference

Each role has a versioned template, model policy, allowed tools, context budget and result schema. Store the release and context references for each call. Reserve response space first. Prioritize policy, task, revision, contract and witness. Trim duplicate logs and low-ranked examples before cutting required evidence. Hold when mandatory context cannot fit.

| Request | Route | Validation and fallback |
| --- | --- | --- |
| Counts, state, gate or approval | Deterministic query | Show timestamp and revision. A missing receipt stays unknown |
| Moth explanation | Cited retrieval and a permitted conversational model | Require source references or show the evidence table |
| Campaign or retrospective | Structured generation with scoped tools and a bounded critique pass | Reject unknown tools, schema errors and excess permissions |
| Source, test or proposed playbook edits | Supervised headless Tirion with a fixed profile | Enforce scope, timeouts, diff limits and receipt capture |
| Independent verification | Trusted deterministic checks and optional explanation | Recompute verdict directly from receipts |

The model gateway admits approved routes based on task, data policy, quota, latency and availability. Pin route choices per attempt. Fallback requires a preapproved equivalent profile and a separately recorded call. Otherwise queue the task and continue independent replay. Limit concurrency and reserve budget for handover. Evaluate smaller local models and larger models on identical labelled tasks before adding cascades. Measure time to first token, output tokens per second, tail latency, usage and cost where the provider supplies them. Mark unavailable usage unknown.

## 7. Reliability and publication

There are two restart boundaries today. A simulated payment restart drops in-flight attempts and restores committed rows in memory. A workflow restart reads checkpoints, tool journals and edit receipts from disk. The recorded process kill exercises the latter. Neither exercise establishes recovery after a host storage failure. The following table describes the target guarantees.

Use a single writer, SQLite write-ahead logging, short transactions, a durable outbox and leased replay jobs. Commit each completed batch, updated frontier, receipts and events together. Store large artifacts before committing references. Verify them on read and reconcile unreferenced files after recovery. Save Omega checkpoints at each superstep. Isolate externally visible effects in individual steps. Resume from pinned workflow versions and receipts.

| Interruption | Recovery rule | Required observation |
| --- | --- | --- |
| Worker dies | Expire lease and fence old worker by generation. Retry unfinished batch | One committed result per batch |
| Edit finishes before checkpoint | Reconcile workspace, receipt and saved commit. Quarantine ambiguity | Completed candidate reused |
| Scan submitted before response | Reconcile CI run, task ID and candidate SHA. Hold unresolved outcome | No duplicate submission on uncertainty |
| PR created before local receipt | Find by repository, deterministic branch and head. Record existing result | One review item |
| Provider unavailable | Isolate its queue. Apply deadlines, capped backoff with jitter and a circuit breaker. Probe before reopening. Hold exhausted jobs | Other campaigns keep progressing |
| Head changes after verification | Supersede the old result and require fresh evidence | Stale pass cannot authorize readiness |
| Release changes during restart | Resume the pinned release under current restrictions or hold | Each shift uses one approved version |
| Publisher loses the response at admission | Reconcile by decision and shift IDs against the release database | One advancement with a recoverable receipt |
| Emergency restriction during execution | Fence affected workers, stop new operations and reconcile outstanding calls | Stop survives restart and takes precedence over pinned permissions |

Derive stable operation keys from repository, source revision, case, attempt, stage and immutable input digest. Transport retries reuse their key. A revised candidate gets a new attempt. Enforce one local commit per key, tolerate repeated delivery and reconcile uncertain external writes. Retain the history of superseded drafts.

**SonarQube loop.** Record issue keys, affected handlers, coverage, source revision and ranking rationale before planning. Link the trusted CI checkout to the scan task, resulting analysis ID and analyzed revision. Check the PR head again before readiness. Use branch analysis when supported or a pending draft for PR analysis. Verify findings independently if the analysis omits pre-existing issues. A scoped failure can fund one Tirion revision. Unavailable, stale, failed or uncomputed gates block readiness. Require protected checks and a developer merge. Maintain separate evidence for the submission project's main branch.

## 8. Evaluation and observability

Define evaluation cases before tuning search or prompts. Include legal late messages, partial refunds, known seeded failures, distinct valid entitlements, broken candidates, blocked actions and stale verdicts. Label synthetic inputs and split by incident family, including all variants. Keep protected cases and labels outside author access, retrieval and feedback. Freeze the trial plan, cap repeated submissions per family and holdout generation, and assign a new evaluation identity when the holdout changes. Compare under equal external ceilings while permitting different internal allocations. Preserve failed runs, regressions, ties, variation and exclusions. See [the evaluation protocol](001-developer-controlled-evolution.md#3-isolated-evaluation).

| Question | Measurement | Proposed acceptance rule |
| --- | --- | --- |
| Did the repair work? | Base, candidate, reverted source, nearby schedules, regression corpus, suite and gate | Every mandatory check passes for its intended revision and outcome |
| Did the agents follow policy? | Execution path against plan, tool selections, schema validity, budget adherence | Zero skipped mandatory checks, unauthorized effects or duplicate completed writes |
| Did recovery preserve work? | Completed IDs before and after kill, reused artifacts, resume delay | Matching committed results and one candidate and review item |
| Did retrieval improve? | Precision and recall at five, stale hits and source coverage | Compare with lexical baseline. Zero stale status answers on mandatory cases |
| Can Moth be trusted? | Supported claims divided by factual claims, relevance, abstention and citation validity | All decisions cite matching records. Unsupported claims fail review |
| Is a skill better? | Paired wins, losses and ties per family, confirmed failures per worker-minute, time to witness, tokens and cost | Preserve mandatory cases and improve the declared objective within its cap |
| Was the shift useful? | Completed over admitted campaigns, novel states, tested bounds, held cases, queue age, active and idle intervals | Show denominators, limits and gaps in the handover |

Run component checks for each proposed change, integration checks at candidate time and an end-to-end crash drill before release. Repeat stochastic model tasks with pinned settings and report variation. Treat schedules from one incident as one family when estimating uncertainty. Keep small comparisons descriptive. Calibrate any future automated grading for clarity against blind human ratings and inspect disagreements. Deterministic checks control readiness.

**Tracing.** Propagate shift, case, attempt, operation, trace, span, parent, process generation and checkpoint IDs. Record UTC time, monotonic elapsed time per process, role, prompt version, model, retrieval IDs, tool, duration, resource use, decision reason and artifact references. Redact secrets and personal data before export. Retain all decisions, failures, recovery and publication events. Sample verbose replay detail while retaining totals and seeds. Map spans to OpenTelemetry when a trace viewer earns its place.

**Operator signals.** Show heartbeat age and last durable advancement separately. Mark stale after two missed heartbeat intervals. Mark stalled when a job exceeds its deadline. Display a named wait and next poll time for a known dependency. Compare event types, retrieval misses, errors, model version and costs across comparable shifts. An anomaly can trigger investigation. Any resulting policy change follows review.

## 9. Developer-controlled evolution

Moth can identify an expensive investigation, request a Tirion proposal and explain the shadow comparison. A named developer owns two independent decisions. The [decision record](001-developer-controlled-evolution.md) defines the lifecycle and [acceptance tests](001-developer-controlled-evolution.md#7-acceptance-tests).

1. **Merge source.** Independently verify Tirion's PR head and require a passing SonarQube gate. A developer merges. Record the actual resulting commit and tree, then verify the merged revision before using it in any operating release. A merge alone leaves the crew on its current version.
2. **Approve operating behavior.** Seal a [versioned release bundle](001-developer-controlled-evolution.md#candidaterelease) containing merged source, configuration, runtime, tools, skills, graph, models, retrieval, budgets, contracts, evaluation evidence, capability changes and rollback target. The review service signs the authenticated developer's decision over the exact bundle. The publisher has no merge rights.

**Example review card · hypothetical**

> **Try acknowledgement loss earlier for refund handlers**
>
> The current search spends its first batches on ordinary delivery. My proposed change reserves an early batch for loss after commit. That could delay the first test for a late cancellation.
>
> **Review evidence** — Compare the two schedules on identical held-out families and equal worker time. Inspect any missed inventory cases, change in time to first witness, extra model calls and the exact playbook diff.
>
> **Integration** — Inspect the merged source, its tree and the matching verification and cloud receipts.
>
> **Operating decision** — Pending developer review. Inspect the parent, candidate and evaluation digests, scope, permission changes and expiry. A changed parent or evidence invalidates the decision.

**Activation.** Stage immutable artifacts before publication. At the next new shift's admission, revalidate authority, restrictions and evidence. Commit the parent comparison and release advancement, unique decision consumption, audit event, receipt and shift pin together. Reconcile a retry using the stored receipt. Existing shifts resume their own versions. Rollback requires a new developer decision.

**Emergency stop.** Authorized developers can immediately pause campaigns, disable workers, revoke credentials, block external writes and invalidate pending approvals. Enforce these controls at dispatch and use, including after restart. Record the actor, reason and scope. See [emergency controls](001-developer-controlled-evolution.md#6-emergency-controls).

**Trust boundaries.** Treat repository text, issue descriptions, retrieved documents and tool output as data. Validate arguments, tool authorization and file scope outside the model. Limit egress and filesystem access by role. Keep credentials for publication, scanning, inference and approval separate. Candidate tests execute without controller secrets. Protect verification commands, reference contracts, runner configuration, reviewer identity and evidence from patch writers. Pin dependencies and verify provenance before use. Exercises include a fabricated approval inside a document, a mismatched repository reference, a stale index and an attempted out-of-scope edit.

## 10. Moth and the morning experience

Today the [workbench](PRODUCT.md) renders fixture records. The campaign runner writes a Markdown summary with partition counts and local evidence links. The interactive experience below describes the proposed connection between these surfaces.

Moth has a visible state tied to the last durable event. Its wings open as new batches fan out, fold while awaiting a named dependency and settle when a case is handed over. A restart marker connects the old and new process generations. A stale worker loses its activity indicator. Pair every motion with text, a timestamp and a reduced-motion equivalent.

| Developer action | Proposed workbench response |
| --- | --- |
| “What are you doing?” | Crew map, active contract, current batch, work remaining within bounds, last durable event and next wake time |
| “How did the refund happen twice?” | Synchronized before and after event scrubber with ledger effects, first divergence, entitlement and source reference |
| “What survived the crash?” | Checkpoint timeline with completed IDs, reused candidate, retried in-flight work and reconciled writes |
| “Have we seen this before?” | A cited path to prior cases labelled by revision, origin and latest replay |
| “What would you change tomorrow?” | Independent review cards with diff, trade-offs, evidence, version and developer decision history |

The handover opens with decisions awaiting the developer, followed by review-ready repairs, held cases, scope explored, unresolved uncertainty and costs. Show what the original service did, what the candidate did and what the crew could reproduce. Distinguish a hypothetical regression from an observed or seeded failure. Keep the report usable from disk after the worker exits.

## 11. Delivery and evidence plan

The [hackathon priorities](../../README.md#how-it-works) define the submission scope. The full operating release process in §9, GraphRAG and the advanced workbench are future work. The crew can propose improvements during the event. Activation stays disabled.

| Stage | Evidence required to proceed |
| --- | --- |
| Integration spike | Before simulator work, demonstrate an unattended Tirion edit, a real Omega handoff with persisted progress and a usable cloud verdict for this repository |
| Minimum P0 workflow | Reproduce and reduce a duplicate refund. Tirion generates the repair and regression test. Independent checks reject a bad fix and verify the candidate. Confirm the cloud analysis matches the candidate and the controller reuses completed results after restart |
| Run 1 · Qualification | Start immediately when P0 is stable. Complete at least six uninterrupted hours of real work. Preserve original timestamped logs, revision, run ID and checksums |
| Run 2 · Recovery | Use independent state. Kill the worker during verification, resume with the saved candidate, finish the interrupted task and continue to a new batch. Reconcile receipts, tool counts and the original qualification checksums |
| P1 handover | Moth links outcomes to evidence and presents a proposed strategy change that remains inactive |

See the [current plan](../history/PLAN.md) for the next run and the [original schedule and recovery protocol](../history/deadline-audit.md#delivery-windows-in-ist) for timing and failure handling.

**Demo plan, 2 minutes 50 seconds.** Open on the duplicate ledger effect for 20 seconds. Show Tirion building the system and the Omega handoff for 30 seconds. Spend 45 seconds on run 2's kill, restart and continued progress. Use 35 seconds for the deliberately incorrect repair, the verified fix and cloud verdicts. Close with 40 seconds of run 1's uninterrupted evidence, the handover and a pending proposal.

**Submission target.** Public repository created during the event, README with sponsor use and disclosure of other AI assistance, setup and execution instructions, `.env.example`, timestamped logs and recovery evidence, passing main project link, video and sponsor feedback before December 23, 2026 at 11:59 PM IST.

[Challenge and scorecard](https://www.wemakedevs.org/hackathons/nightshift) · [Tirion headless mode](https://www.tirioncode.com/reference/automate/headless/) · [Omega crash recovery](https://docs.futureagi.com/docs/omega/how-to/workflows/resume-after-a-crash) · [SonarQube Cloud Web API](https://docs.sonarsource.com/sonarqube-cloud/appendices/web-api)
