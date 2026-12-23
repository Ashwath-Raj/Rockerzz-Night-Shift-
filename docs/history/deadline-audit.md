# ProofShift Night Crew • Technical and deadline audit

**Rockerzzz · December 20, 2026 · 14:22 IST baseline · Planning review**

**Original planning verdict.** At the time of this review, 81 hours 37 minutes remained until December 23 at 23:59 IST. The full architecture exceeded the available time. A smaller submission depended on proving an unattended edit, a two-agent handoff and a traceable cloud scan.

**December 20 follow-up.** The [sponsor spike](../sponsor-spike.md), [refund replay](../../README.md#replay-the-refund-regression) and [short recovery drill](../../runs/milestone/README.md) now have evidence. See [STATE.md](STATE.md) for tested revisions and [PLAN.md](PLAN.md) for remaining work. The estimates, schedules and acceptance criteria below preserve the original planning baseline for the [architecture](../design/ARCHITECTURE.md), [release decision](../design/001-developer-controlled-evolution.md) and [design index](../design/design-index.md).

## 1. The decision that protects the deadline

Build one overnight investigation around **a committed refund whose acknowledgement is lost**. An owned sample application is permitted. Keep it in the public submission repository so the service, its tests and substantial agent code are all analyzed. Label any seeded failure. Require the engine to discover a failing legal history from a declared search space, reduce it, falsify an inadequate fix, and verify a Tirion-authored change. That gives the team one reproducible engineering result and a separate demonstration of its own recovery. [NIGHT SHIFT rules and FAQ](https://www.wemakedevs.org/hackathons/nightshift)

| Keep for submission | Cheaper implementation of the intent | Reserve for later |
| --- | --- | --- |
| Two model-backed agents running on Omega | Cartographer chooses a bounded campaign using live Sonar evidence. Investigator evaluates a witness and selects the next permitted check. A deterministic controller validates both | Five independently deployed roles, negotiation and dynamic role discovery |
| Tirion as primary development tool and sole runtime editor | One isolated edit plus one evidence-driven correction, one candidate branch and one PR | Parallel patch generation, autonomous merge, arbitrary repositories |
| Independent correctness checks | One ledger contract with duplicate, distinct and partial refund cases. A deterministic tool owns readiness | Inventory, full fulfillment, mutation campaigns, generic simulation language |
| Durable work | One local controller, one replay process, serial side effects, SQLite receipts and Omega checkpoints | Distributed leases, general workflow compiler, concurrent writers |
| Moth and evidence graph | Read-only handover with before/after ledger, event links, process restart marker, PR and reason for any hold | Live animated workbench, unrestricted chat, vector indexes and model gateway |
| Developer-only evolution | Emit a proposed strategy change with comparison evidence, marked pending. Keep activation unavailable in this release | Signing service, release publisher, automatic promotion, shadow infrastructure |

**Authority stays with developers.** Pin a developer-selected starting revision and configuration. The controller may create a scoped review branch and propose an improvement. It cannot merge, change its startup configuration, install a skill, promote a trace to planning memory or activate the proposal. The hackathon scope ends at proposal generation. The [full release protocol](../design/001-developer-controlled-evolution.md) describes a future capability.

```mermaid
flowchart LR
    S[Sonar issues and revision] --> P[Omega Cartographer]
    P --> R[Bounded ledger replays]
    R --> I[Omega Investigator]
    I -->|confirmed witness| T[Tirion edit]
    T --> V[Trusted verifier]
    V -->|local proof| D[Draft PR and CI]
    D --> G[Sonar verdict]
    G -->|one scoped correction| T
    G -->|pass or hold| M[Moth handover]
    I -->|inconclusive| M
    M --> H[Developer review]
```

The diagram shows the orchestration loop. Each correction creates a new acyclic attempt. The state machine enforces transitions. The evidence graph links results across attempts. The two agents communicate through persisted case references.

## 2. Capacity and critical path

Assume each person has 6 focused hours left today, 9 on each of December 21 and 22, then 6 on December 23 before the internal submission target. That gives **60 person-hours**, including integration, debugging, documentation and recording. Deduct 12 for interruptions and rework to get 48 allocatable hours. The first overnight window has only **30 gross person-hours** available beforehand. Both people must work in parallel. Extra unattended hours cannot replace hands-on integration time.

| Work package | Ashwath | Udbhav | Total person-hours | Exit evidence |
| --- | ---: | ---: | ---: | --- |
| Public repo, CI, Sonar baseline and draft PR check | 4 | 0 | 4 | Real main and candidate results with revision mapping |
| Tirion development recording, model setup and two Omega agents | 0 | 4 | 4 | Successful unattended file edit and two distinct persisted outputs |
| Sample service, independent oracle, search and reduction | 6 | 1 | 7 | Green existing tests, reproducible seeded failure and passing controls |
| Checkpoints, receipts, recovery and bounded scheduling | 1 | 5 | 6 | Kill and resume with stable case and candidate identity |
| Integrated worker, verifier, GitHub and Sonar feedback | 3 | 3 | 6 | Actual repair, draft, matching scan and verdict |
| Preflight, resource measurement and launch | 1 | 1 | 2 | Timed rehearsal with realistic throughput |
| **To first attempted run** | **15** | **14** | **29** | **Only one gross person-hour of margin** |
| Recovery campaign, continued operation and evidence checks | 3 | 3 | 6 | Reproducible judge drill and reconciled receipts |
| Moth handover, provenance and pending proposal | 1 | 3 | 4 | Report reconstructed from persisted events |
| Fresh checkout, README, demo, final gate and submission | 4 | 3 | 7 | Public links and final submission confirmation |
| **Planned total** | **23** | **23** | **46** | **Two hours spare after the 12-hour reserve** |

These are optimistic bottom-up estimates. A 25% overrun takes 57.5 person-hours and consumes almost all gross capacity. At 20 focused hours each the plan is six hours short even before contingency. If the team only has that time, replace the interactive handover with generated Markdown, report a single pending recommendation, and use a fixed scenario enumerator and predeclared handler map. Never remove qualification evidence or developer control to recover time.

The full design additionally needs its own release service and adversarial tests, multi-contract simulator, registry/compiler, graph retrieval evaluation and interactive console. Even a planning allowance of one day per subsystem at six focused hours adds 30 person-hours and exceeds gross capacity by 16. This is a sensitivity check, not a delivery estimate for production infrastructure.

### Sponsor integration spike

Complete all three checks in the target environment **before implementing the simulator**. Use a small Tirion-authored change in this repository to exercise the path end to end. Keep the following evidence for each check.

| Owner | Check | Pass condition |
| --- | --- | --- |
| Udbhav | Headless Tirion | An unattended edit produces a scoped diff and a successful final result with the intended model and permissions |
| Udbhav | Persistent Omega workflow | Two model-backed roles exchange an artifact. Restart from disk and demonstrate reuse of the first completed result |
| Ashwath | SonarQube Cloud | A real scan of the repository returns a usable verdict linked to the intended commit. Confirm main and PR analysis can run without manual intervention |

Resolve any failed check before starting simulation work. Test the actual credentials, operating environment and CI event used by the crew. Preserve redacted receipts and record Tirion authoring the project.

### Delivery windows in IST

The dates below are targets. **Launch qualification immediately when the minimum P0 workflow is stable**, even if that happens earlier. A successful preflight includes a full repair, rejection of a bad candidate, verified revision mapping, restart from a saved checkpoint and measured work available for six hours. Moth, evolution proposals and the dashboard are outside the launch criteria.

| Target | Decision and measurable exit |
| --- | --- |
| **Dec 20, 18:00** | Complete the sponsor spike. Confirm team registration and repository access. Treat any unresolved integration as the first blocker |
| **Dec 20, 22:30** | After all three checks pass, establish the handoff contract, reproduce a seeded service failure and save a durable witness |
| **Dec 21, 15:00** | Join the tracks. Sonar evidence changes a campaign decision. Tirion writes the test and repair. Independent checks distinguish the bad and correct candidates |
| **As soon as P0 passes** | Launch run 1 immediately and leave it unattended for at least six consecutive hours. Target seven hours. Dec 21 at 22:00 is the planning backstop for the first start |
| **After run 1 closes** | Freeze its evidence and verify continuity. Record any failed attempt separately. Prepare run 2 in a fresh directory and use a separate checkout for subsequent work |
| **Dec 22, 20:00 → Dec 23, 03:00** | Run 2 is a dedicated recovery and endurance test. Inject a hard stop, resume from its own checkpoint, complete additional work and reconcile the evidence |
| **Dec 23, 07:00 → 14:00** | Reserve a separate uninterrupted qualification attempt if run 1 failed or lacks evidence. Give it a new ID. Prepare video and docs independently of the running instance |
| **Dec 23, 14:00–19:00** | Publish redacted evidence, verify the final main analysis, video duration, public links, README, feedback form and submission. Internal deadline 19:00 leaves 4 h 59 min for upload or gate problems |

### Evidence isolation and recovery

1. **Run 1 · Qualification.** Pin the revision, configuration and shift ID. Write timestamped events under a unique run directory. Preserve original logs and a checksum manifest after close. Keep raw artifacts private where necessary and create separate redacted copies for publication. Do not edit, append to or reuse this run's state during the recovery drill.
2. **Run 2 · Recovery.** Use a fresh run ID, queue, checkpoint store, workspace and branch. After witness and candidate persistence, record completed operations, candidate SHA and tool counts. Stop the worker group during verification. Resume run 2 with the same logical ID and state, recording the new process generation.
3. **Continued operation.** Require verification to finish, at least one subsequent independent batch to commit, and a final handover to reconcile with the event log. Check one receipt per completed operation, the same saved candidate, no duplicate edit or PR, and an intact run 1 checksum manifest. Record incomplete work and retries explicitly.
4. **Independent outcomes.** Report qualification duration and recovery results separately. A failed qualification attempt requires its own fresh uninterrupted window. Never combine intervals across the two exercises.

A six-hour start after **17:59 IST on December 23** cannot finish by the official cutoff. Even exactly 17:59 leaves no submission time. Count one uninterrupted interval. Answering an agent breaks the hands-off window. The judges may repeat the recovery test. [Organizer FAQ](https://www.wemakedevs.org/hackathons/nightshift)

## 3. Integration risks that can disqualify the entry

**P0** blocks qualification, invalidates proof or risks unauthorized actions. **P1** threatens credible results or the schedule. **P2** is a production gap outside the submission boundary. Each row gives a failure, a decision and an observable acceptance check.

| ID | Failure mode and impact | Required disposition and proof |
| --- | --- | --- |
| P0-01 | The public repository, developer permissions and Sonar project are unverified. A linked account can still lack analysis or PR rights | Confirm both team members, project owner, public access and creation date. From the intended identity, exercise a real branch, PR and scan. Check links signed out |
| P0-02 | Headless editing remains unverified. Default permissions or model limits can stop overnight work | Record a successful headless edit with the overnight profile during the spike. Check tool permissions, a real bounded diff and completion. Test denial, empty patch, timeout and partial result. Preserve development evidence and disclose other AI assistance. [Tirion headless mode](https://www.tirioncode.com/reference/automate/headless/) |
| P0-03 | Omega appearing only as a subprocess launcher makes the agent handoff unconvincing. An unregistered agent or echo backend can pass a shallow smoke test | Show two registered, model-backed Omega steps with different responsibilities. A valid plan selects a replay. The resulting witness changes the second agent's recommendation. Record actual model, roles, input references, outputs and recovery. [Organizer walkthrough](https://www.wemakedevs.org/blogs/how-to-build-agents-that-pick-up-after-a-crash) |
| P0-04 | The architecture allows validation branches. The Free plan restricts branch analysis and PR targets | Default to one same-repository draft PR targeting main. Verify actual plan, draft trigger and analysis visibility on day one. Use branch analysis only if proven. [Sonar plans](https://docs.sonarsource.com/sonarqube-cloud/administering-sonarcloud/managing-subscription/subscription-plans) |
| P0-05 | Automatic analysis cannot ingest the planned JS/TS coverage. A scan without coverage can mislead prioritization | Select CI-based scanning, disable overlapping automatic analysis, generate LCOV first and verify imported files and denominators. Record unavailable data distinctly from zero coverage. [Sonar coverage guidance](https://docs.sonarsource.com/sonarqube-cloud/analyzing-source-code/test-coverage/javascript-typescript-test-coverage) |
| P0-06 | A workflow-created PR can wait for human approval. A push with the workflow token can suppress downstream automation | Use a separately scoped, developer-authorized controller identity and rehearse the exact automated trigger. A queued scan that requires a click fails preflight. [GitHub token behavior](https://docs.github.com/en/actions/concepts/security/github_token) |
| P0-07 | A PR event can point to a synthetic merge commit. A stale check or matching branch name can greenlight the wrong patch | Capture base SHA, PR head, checkout SHA, tree, CI run and attempt, project, PR, scan task, analysis and gate. Explicitly scan the intended head. Hold on a mismatch. Test head and base advancing mid-scan. [GitHub PR events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) |
| P0-08 | PR analysis covers changes. A green gate cannot demonstrate closure of an older issue or repair of a semantic defect | Capture a real Sonar issue and show its effect on ranking or revision. Resolve it visibly with Tirion and check the applicable analysis. Prove the refund fix separately with replay. Read main after the last evidence commit. A missing or uncomputed gate fails acceptance. [Sonar analysis scope](https://docs.sonarsource.com/sonarqube-cloud/analyzing-source-code/concepts) |
| P0-09 | One hosted Actions job reaches its execution limit at six hours | Run the supervisor on a persistent host. Keep Actions for short trusted checks. Rehearse on AC with suspend and reboot behavior checked. [Actions limits](https://docs.github.com/en/actions/reference/limits) |
| P0-10 | A schedule finishes early, remains blocked, or spends six hours emitting heartbeats | Size real work using §5. Record batch counts, progress, meaningful agent decisions, waits and idle time. Preserve one uninterrupted shift with no human response and a separate filmed kill |
| P0-11 | Data and authority coexist in one checkout. A changed test can inherit tokens or influence its own gate | Keep credentials and publication outside candidate execution. Enforce protected branches, restricted paths and independent runner identity. Require an isolation preflight. Disable automated remote writes if isolation fails and report the integration gap |
| P0-12 | Last-minute evidence publication breaks the final quality gate or a reviewer cannot reproduce recovery | Reserve the last five hours before the internal deadline for release. Validate a fresh checkout, public links, environment example, log replay, main gate, recording under three minutes and feedback receipt |

## 4. Subsystem failure analysis

### Agent contracts, workflow and state · Architecture §§1–3

| ID | Gap and consequence | Required design or acceptance check |
| --- | --- | --- |
| P1-01 | Responsibility is split across Cartographer, Moth and Repair. An agent might interpret an explanation as an instruction | Cartographer proposes, Investigator reviews, controller validates, Tirion edits. Moth reads evidence. Reject unauthorized senders and out-of-order or contradictory handoffs |
| P1-02 | An agent may choose a nonexistent handler, spend unlimited tokens or repeatedly emit malformed structures | Fixed handler map, typed outputs and allowlisted tool IDs. Bound response size, model calls, duration and cost. Reject unsupported fields. One correction then hold and advance another case |
| P1-03 | The workflow drawing compresses scope failures, inconclusive replay, retries, cancellations and partial joins into success paths | Define terminal outcomes for exhausted, verified, held, superseded and cancelled. Every nonterminal state has a deadline or wake time. Persist the required check set before dispatch. A skipped or missing check blocks readiness |
| P1-04 | Polling Sonar inline can starve investigation. A generic fan-out can saturate the model host | Use a due-time queue. Execute one bounded action, persist the next wake time and return control. Reserve verification and report time. Prove replay advances while a scan waits |
| P1-05 | A full graph compiler, manifests and runtime-selected edges introduce version and cycle bugs | Ship a fixed versioned workflow. Validate retry bounds and bindings before dispatch. Resume only the original graph. Keep a failure record when incompatible |
| P1-06 | Two related failures generate conflicting edits or a branch analysis triggers another campaign recursively | Freeze one base per shift. Exclude generated branches and evidence paths from discovery. One open repair per handler and base. Group related witnesses and retest every member before closing |
| P1-07 | A case marked ready becomes stale between the final read and publication | Require protected server-side checks and explicit developer merge. Record the evaluated base and head on every verdict. Reevaluate after updates. A previously green row is historical evidence |

### Replay, reduction and verification · Architecture §4

| ID | Gap and consequence | Required design or acceptance check |
| --- | --- | --- |
| P1-08 | The demonstration can accidentally verify a simulator that never executes repository code | Drive a real handler from the pinned checkout through a delivery adapter. Check its committed ledger and outbox independently. Discard process memory between commit and redelivery |
| P1-09 | No precise delivery model or settlement rule. Reordering an impossible event produces a false defect | Declare dependencies, stable entitlement IDs, distinct delivery IDs and allowed loss points. A schedule with invalid prerequisites is rejected. Remaining pending work at the bound is inconclusive |
| P1-10 | Checking only total money misses a duplicate partial refund. Dropping every refund can satisfy an upper bound | With capture 1,000 cents, require entitlement A for 300 and B for 200 to post exactly once each. Redeliver A with both identical and changed delivery IDs. A missing effect, two A effects, or a suppressed B must each fail. Include two orders sharing a local ID |
| P1-11 | Reusing production deduplication logic in the oracle hides a common defect. Attribution to a handler can be guessed | Compute expected effects from the approved input entitlements in a separate harness. Pair a lost-ack history with a normal control. Report the first divergent step and observed effect, and label causal hypotheses |
| P1-12 | Nondeterministic clocks, retries, random IDs, concurrent workers and test pollution make witnesses unreplayable | Pin seed, order, virtual time and initial state. Run the same base witness twice in clean stores. Hold disagreement. Establish that ordinary tests pass on the untouched base |
| P1-13 | State deduplication discards distinct histories, or reduction swaps one bug for another | Start with canonical trace deduplication only. Require same invariant, logical business key and divergent effect during reduction. Preserve causal dependencies, original witness and reduction budget. Avoid claims of global minimality |
| P1-14 | Candidate hard-codes a witness, skips an assertion or deletes functionality | Freeze the oracle, existing tests and CI configuration. Permit a scoped handler and a new test. Rerun unseen identifiers, alternate amounts, legitimate partials and redelivery. Restore base source with the new test and require the named assertion to fail |
| P1-15 | A crash of the build or an unrelated test failure is misread as a successful negative control | Distinguish failed assertions, process errors, missing tests, timeouts and exceptions. Compare test counts and assertion identity. Force a compiler error and prove it cannot qualify |
| P1-16 | A single synthetic family is presented as broad reliability proof | Report tested bounds, excluded schedules and fixture provenance. Demonstrate a second history concealed from the proposal author. Limit claims to modeled delivery, never general distributed correctness |

### Persistence, restart and external effects · Architecture §7

Omega documents that an interrupted superstep can rerun all its nodes. Its checkpoint alone cannot settle whether an external effect completed. [Omega crash recovery](https://docs.futureagi.com/docs/omega/how-to/workflows/resume-after-a-crash)

| ID | Gap and consequence | Required design or acceptance check |
| --- | --- | --- |
| P0-13 | A receipt commits but the Omega checkpoint lags, or a checkpoint advances without the result | Commit domain result and event first. A replayed node reads the durable result by operation key. Store and acknowledge checkpoints durably. Refuse a checkpoint referencing an absent result. Inject both mismatches |
| P0-14 | A kill after Tirion finishes or GitHub accepts a write leaves a lost response | Persist intent before dispatch. Reconcile saved invocation, deterministic workspace, candidate commit, remote head, PR and scan before retrying. Hold a genuinely ambiguous outcome. Distinguish an interrupted attempt from a completed edit |
| P0-15 | Restart creates a new engine run ID, duplicates a job, or leaves an old child still writing | Keep stable shift, case, action and attempt IDs across engine runs. Record engine lineage. Acquire exclusive supervisor ownership, fence old generations and contain worker descendants. Start two supervisors against one state directory as a test |
| P1-17 | A polling read reuses an old pending response indefinitely, or each retry gets a fresh remote-write key | Give writes stable keys scoped by repository, operation, base, branch and logical intent. Polls obtain fresh snapshots with increasing observation IDs. Cap retries and total elapsed wait, including after restart |
| P1-18 | Repeated full frontier and trace objects make checkpoint serialization dominate runtime | Persist compact batch cursors and artifact references. Store representative traces, aggregate duplicate counts and retain failure detail. Measure checkpoint size at the beginning and end of rehearsal |
| P1-19 | Disk fills, the writer blocks on a network call, or Moth holds a long read and prevents WAL recycling | Use short read and write transactions, bounded queues and disk headroom alarms. Never hold a transaction during inference or network I/O. Monitor the WAL separately. [SQLite WAL behavior](https://www.sqlite.org/wal.html) |
| P1-20 | State lives in temporary storage, artifacts are only partly written, or logs disagree with committed results | Use persistent local storage. Finish and verify artifact writes before referencing them. Rebuild redacted logs from ordered DB events after interruption. Corrupt a referenced artifact and require a hold |
| P1-21 | Clock change or suspend masquerades as qualifying work. A crash drill disrupts qualification | Record UTC, process generation, monotonic durations, boot identity, gaps and interventions. Distinguish suspend from waiting. Use independent state directories and run IDs for rehearsal, drill and qualification |
| P1-22 | A hard kill is tested only during a harmless wait | In addition to the filmed verification kill, test a committed result before checkpoint and a remote write before acknowledgment. Count Tirion calls and remote effects independently of optimistic status messages |

**Recovery invariant.** A completed unit has an immutable durable receipt that can be read back. Resume at the first outstanding unit. Preserve results for completed independent checks. An unfinished batch can repeat uncommitted computation. Unreconcilable writes must surface for review. A power-loss or disk-loss guarantee would require additional evidence beyond the process-kill drill.

### Knowledge, inference, observation and presentation · Architecture §§5, 6, 8 and 10

| ID | Gap and consequence | Required design or acceptance check |
| --- | --- | --- |
| P1-23 | Two revisions share an issue key or a trace is attached to the wrong order | Use repository, revision, case, attempt and event IDs in relations. Model a violation on a specific replay, not intrinsically on a trace. The same trace must be able to pass on the candidate |
| P1-24 | A historic pass, stale index or retrieved instruction contaminates a current decision | Derive verdicts from authorized receipts and fresh head checks. Keep retrieved text out of tool permissions and release control. Use deterministic joins for the first report. Test with a stale green result beside a live pending one |
| P1-25 | Model output invents a source or leaks content. Context truncation drops the invariant | Require valid source references and mandatory context. Sanitize output and escape report text. Strip credentials, personal data and prompts from public artifacts. Fall back to factual rows if generation fails |
| P1-26 | Provider returns a partial edit, unavailable usage, rate limit or expired login | Check exit status, final record, scope and working tree. One permitted profile and a measured call budget. Unknown costs remain unknown. Back off with a deadline, then hold. Keep independent deterministic work flowing |
| P1-27 | Agent state and dashboard disagree after restore. No visible distinction between working, blocked and asleep | Project status from persisted transitions. Show last progress, heartbeat, wait dependency, next poll and restart marker. Rebuild the same handover from disk after exit. Skip always-on web infrastructure |
| P1-28 | Aggregate counts hide reused traces, failure families, aborted cases or zero denominators | Count unique schedules separately from retries, groups and fixes. Report explored bounds, unresolved cases and active versus idle intervals. Show unavailable metrics as such. Include an unfavorable result |
| P2-01 | An unrestricted GraphRAG or model cascade creates indexing, access, reproducibility and cost burden | Require a labelled retrieval benchmark, stale revision controls, scoped caches and a meaningful measured gain before adoption. The design index is a reference catalogue |

### Developer control and evolution · Architecture §9 and ADR 001

The approval design is internally stronger than the proposed initial deployment can presently enforce. Keep preparation autonomous and activation disabled until these gaps have acceptance evidence.

| ID | Gap and consequence | Required disposition |
| --- | --- | --- |
| P0-16 | Same machine, same user and writable config could let a worker modify policy, credentials or the next startup command | Separate protected startup inputs, CI and control state from patch and test processes. Inspect generated, untracked and linked files as well as tracked diffs. Stop and hold on boundary failure |
| P1-29 | Normal merge of agent code could activate it implicitly through a checkout refresh | Separate analysis target from controller release even in a monorepo. Pin the controller on startup and resume. Prevent self-update, hot reload and automatic corpus promotion |
| P1-30 | Revocation races with queued writes or cached authorization | Use a developer-controlled stop outside the crew, checked immediately before dispatch and after restart. Revoke access at the provider if necessary. Reconcile already accepted writes. Keep safety authority above the six-hour objective |
| P2-02 | The first approved parent is unspecified, and the proposed release requires evidence generated by the system it installs | Define a developer-provisioned initial manifest and independent trusted builder. Freeze previous evaluator and authorization policy for evaluating their replacements. Require manual review for changes to the verifier |
| P2-03 | Live identity checks, remote storage and a release database cannot be assumed to share a transaction | Define the authoritative local authorization generation, maximum acceptable staleness, decision consumption and recovery. Fail closed on unknown authority. Test object loss before admission and conflicting receipt reuse |
| P2-04 | Mutable provider aliases and inaccessible model revisions undermine exact reproducibility | Record actual observed versions and provenance. Replay recorded outputs for investigations. Document residual nondeterminism and refuse exact model reproducibility claims when provider pins are unavailable |
| P2-05 | A one-family demo has no independent holdout. Repeated proposals can leak cases through summaries, caches or test feedback | Keep comparisons descriptive, preserve losses, exclude held-out input from author tools and require new incident families before claiming generalization. Freeze scoring and compare equal external ceilings |
| P2-06 | Backup restore could resurrect a consumed approval or relax an emergency restriction | Reconcile publication receipts and control generations against a trusted independent record before admissions resume. Test recovery, key rotation, expiry and revocation before enabling a publisher |

## 5. Throughput, cost and the six-hour workload

**Host constraints.** Plan for a single laptop with limited disk space and GPU memory. Verify model throughput, process isolation, persistent storage and power management under the actual workload before admitting a run.

### Size the work from measurements

The largest risk after sponsor access is finishing too early. A handful of deterministic schedules can run in seconds. An unconstrained search can exhaust memory. Eight independent deliveries have 40,320 orderings. Ten have 3,628,800, before duplicate injection or causal pruning. Only count legal, distinct histories. Store a cursor and regenerate bounded batches rather than materializing every permutation.

Use a sequence of genuine questions within the same contract. Does a retry after commit duplicate an effect? Does a retry with a fresh transport ID behave the same? Do two valid partial refunds survive interleaved duplicates? Can two orders reuse local identifiers safely? Does restart preserve the prior effect? Does the candidate still work when an acknowledgement delay crosses a retry boundary? Replay only histories allowed by the declared grammar and separately report cases that require an unsupported delivery model.

1. Reserve a baseline partition for each mandatory family. Shard by logical order count, entitlement pattern, crash point, retry identity and permitted delay. Record a unique schedule key and stop at the declared bounds. Let Omega choose the next unopened partition using new evidence and remaining budget.
2. Measure persistence, cold and warm model calls, CI and at least one full repair during P0 integration. Record valid unique histories per second by partition, time spent on reduction and verification, queue depth, disk growth, costs, longest wait and recovery duration. Use the measurements to confirm readiness and launch immediately.
3. Estimate remaining work from unique unseen inputs and the fastest sustained representative rate. For seven hours at 10 histories per second, prepare 252,000 useful histories. At 100 per second, prepare 2,520,000. These are illustrative sizing calculations. Confirm there is real task diversity and avoid inflating counts with equivalent inputs.
4. When replay is too fast, expand meaningful cross-order and restart coverage or schedule genuine longitudinal checks on approved revisions. If no additional useful work exists, report exhaustion honestly. Sleeping, replaying identical completed cases or manufacturing timestamps cannot establish the intended workload.
5. If work is too slow, cap exploration and preserve the last hour for the mandatory verification, report and unresolved holds. Keep one seven-hour continuous window as the target. A gap requiring intervention starts a new qualification attempt.

### Proposed resource envelopes for rehearsal

| Resource | Initial bound and bottleneck | Admit the long run only if |
| --- | --- | --- |
| Model calls | One model operation at a time. Plan and investigate per campaign batch, never per individual schedule. One repair and at most one corrective edit per case | Measured latency and provider quotas cover the planned calls plus retries. Both agents and Tirion succeed unattended. A provider budget is confirmed |
| Inference cost | Estimate agent calls × measured cost per call plus Tirion requests, retries and fixed CI charges. Local inference consumes host capacity | Cap spend and request counts before launch. Do not assume a paid fallback. If local inference fails, use only an already-authorized route or hold |
| Storage | Budget 2 GiB for run output and preserve at least 5 GiB free after dependencies, checkouts and recording space. At 100 histories/s, even 1 KiB each costs about 2.4 GiB over seven hours | Keep full failures and summaries plus replayable seeds and cursors. Measure WAL, caches and artifacts too. With linear growth, 30 min of 100 MiB projects to 1,400 MiB before fixed costs |
| Checkpoints | Start at one bounded unit per committed result, one writer and one model task. Trial batches finishing in under 30 seconds | Kill during a batch. Only uncommitted computation repeats. Reporting stays responsive and storage remains bounded |
| Cloud | One active candidate. Reconcile before submitting. Example scan policy of a 15-minute deadline with polls backing off to one minute | Live scan finishes without clicks. A deliberately stale result stays held. If the provider is slow, mark pending and advance independent work |
| Host | AC power, stable network, persistent filesystem, single supervisor, independent machine for recording if available | No manual prompts, unexpected suspend, sustained swapping, killed work or low-space events in rehearsal. Move to another approved persistent host before the run if necessary |

Check peak memory and storage trends from the first completed run when sizing the separate recovery campaign. Preserve the original logs and use a new state directory.

## 6. Release rehearsal and stop decisions

| Gate | Evidence that must exist | Response to failure |
| --- | --- | --- |
| G1 · Development | Tirion sessions visibly author core files, repository history and disclosed assistants | Resolve setup before developing the product with another tool |
| G2 · Omega | Two model-backed agents, typed handoff, persisted next step, same case after forced termination | Reduce to a sequential graph. Keep Omega as the actual runtime |
| G3 · Business proof | Seeded base fails twice, correct candidate passes, bad candidate and reverted fix fail for the named reason, distinct valid refunds survive | Fix the oracle or input grammar before expanding scope |
| G4 · Cloud | Recorded Sonar input changes an agent decision, actual issue and resolution, matching PR gate, check blocks a stale verdict, separate passing main result | Fix identity or CI trigger. If only main works, describe the weaker workflow accurately and hold the PR |
| G5 · Qualification | Run 1 contains at least six consecutive unattended hours, UTC events, elapsed time, completed distinct batches, handoffs and tool receipts | Preserve failed attempts and use a fresh uninterrupted window. Never splice separate runs |
| G6 · Recovery | Run 2 resumes the saved candidate and proceeds to fresh work. Its receipts reconcile with the timeline and run 1 remains intact | Repair reconciliation and repeat the recovery test under a fresh ID. Keep the original qualification evidence |
| G7 · Submission | Public repo created during the event, README with setup, roles, exact restart procedure and other AI tools, secret-free environment example, logs under `runs/`, cloud project URL, passing final main, working video ≤180 seconds, sponsor feedback and submission receipt | Stop feature work. Use the remaining buffer for access, packaging, gate or playback problems |

**Judge drill.** Supply a small reproducible campaign with an explicit milestone after candidate persistence. Tell judges where the stable case ID, process ID, receipt count and next node appear. A fresh checkout must show the recovery behavior with documented prerequisites. Separate an optional saved-evidence viewer from a real live run and label both clearly.

**Suggested 170-second cut.** Open with the double-post and valid second entitlement for 20 seconds. Show Tirion developing the system for 20. Spend 30 on the live Sonar input, Omega agents and witnessed failure. Use 45 for the hard kill, restart and unchanged edit count. Spend 35 on the rejected patch, passing repair, candidate and main gates. Close with 20 on the uninterrupted log, Moth's report and a pending developer-only improvement.

## 7. What remains unverified

The original estimate was 46 person-hours across two overnight exercises. The short drills demonstrated local inference, scoped edits and checkpoint recovery. Sustained throughput, the candidate’s matching cloud verdict, uninterrupted qualification and a separate overnight recovery still need evidence. Track those checks in the [delivery plan](PLAN.md).
