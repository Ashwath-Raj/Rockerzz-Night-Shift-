# Ashwath’s contribution report

**Frozen 21 December 2026 IST** · [Handoff](HANDOFF.md) · [Git history](BRANCH_HANDOFF.md) · [Remaining work](TEAMMATE_ROADMAP.md)

Ashwath delivered the synthetic refund replay, independent business checks, a model-backed repair and restart workflow, a bounded campaign runner and a browser demonstration. The completed history is `milestone/refund-replay` through `f79f96e0cf8b6fa17c34be9c46cab6423e8a6ec5`, included in `main` along with the handoff from `4099acb`. It contains 21 commits from project initialization through the launch review. The last source changes were at `bc402cb`. The next two commits changed reports and evidence. They still change the release identity.

Git records Ashwath Raj as author of that history. This report attributes delivery of the repository to him and preserves the tooling disclosures in the [README](../../README.md#team). Tirion wrote the sample worker, seeded identity, comparison and gate helpers, and the checked-in repair and regression. The [build record](../../runs/milestone/tirion-build.json) includes a cancelled oracle draft. Codex assisted with the independent checker, simulator, harness, frontend, tests, planning and documentation. The public handoff adds documentation only. The unfinished preservation commit remains local. It makes no claim about the proportion of work by each tool.

## Evidence standard

- **DONE** means the stated scope has a passing check or direct observation. A historical result is identified by its own revision.
- **PARTIAL** means working behavior has a named gap.
- **UNVERIFIED** means the relevant end-to-end outcome has yet to be established.
- **MISSING** means the baseline lacks the feature or artifact.
- **BLOCKED** means an external or host dependency prevents acceptance.

### Fresh audit on the exact completed tree

A separate export from `git archive f79f96e` was installed with `npm ci --no-audit --no-fund --prefer-offline` on Linux, Node 24.21.0 and npm 11.19.0. No local secret file or uncommitted source entered that export. The full test command used `CHROME_BIN=/usr/bin/google-chrome npm test`. This also checked whether the project works without the untracked adapters. No model, authenticated API, live repair or overnight run was started for the test suite.

| Check | Actual outcome |
| --- | --- |
| Install, `npm run check` and Vite build | Passed. Both TypeScript checks passed, Vite built 2,235 modules. The second project checks selected refund files only |
| `npm run test:refunds` | **17/17**, zero failures or skips. Seven event tests, three oracle tests and seven replay tests |
| `npm run test:night` | **26/26**, zero failures or skips. Six contracts, five integrity, eleven recovery and four PR tests. Includes five actual child process kills with deterministic workflow inputs |
| `node tests/sonar.mjs`, `node tests/run-directory.mjs`, `node tests/divergence.mjs` | Passed archived gate decisions, directory guard and five divergence checks |
| `node tests/workbench.mjs` after build | Passed navigation, interruption, keyboard focus, state previews, reduced motion and layouts in both themes at 1440, 1024, 390 and 320 px. Automated accessibility assertions ran at the outer widths |
| `npm run spike:verify` | Passed archive consistency for Tirion digest, journal, SIGKILL and resumed outcome |
| `npm run --silent demo:refunds` twice | Byte-identical, SHA-256 `7cbdb1c365c8e2ec927846e331a3ffa6c6773f9237f45b101c3eb9deb6989536`. Totals 800, 500 and 500 cents |
| Read-only live check of remote main and spike PR #1 | **BLOCKED** during this audit. Public GitHub REST requests returned HTTP 403 with zero remaining quota. Sonar project reads returned 200. No combined verdict was established. Git ref advertisement and the earlier GitHub PR inventory succeeded |

### Core engineering

| Scope and status | Source and relevant commits | What passed or was observed | Boundary and remaining work |
| --- | --- | --- | --- |
| Event generation · **DONE** | `engine/events.ts`, `engine/simulator.mjs`, `tests/refunds/fixtures.mjs` · `7a63291` | Event tests reject bad schemas, illegal transitions and unsafe amounts. Seed 2 and one fault reproduce A lost, A acknowledged, B acknowledged | Bounded deterministic grammar. No external broker |
| Refund behavior · **DONE** | `apps/payments/worker.mjs`, `apps/payments/seed.mjs`, `apps/payments/key.mjs`, `apps/payments/retry.test.json` · `c15155d`, `1d90d6b`, `7a63291` | Replay tests show a new ID in generation two. Event 8 duplicates A on the seed. Both reverse-order 250-cent refunds survive on the repair | Synthetic append-only ledger. Distinct entitlements must remain distinct |
| Independent oracle · **DONE** | `engine/oracle.mjs`, `tests/refunds/oracle.test.mjs` · `c15155d`, `7a63291` | Detected duplicate, amount, capture, authorization and swapped-effect faults despite misleading totals. Missing post judged at settlement | Validity of the event plan is established by the simulator. An unsettled clean trace remains inconclusive |
| Search, reduction and verification · **DONE** | `engine/witness.mjs`, `engine/verification.mjs`, `tests/night/contracts.mjs` · `c15155d`, `b8ba7a1` | Confirmed the failure, reduced three attempts to two, rejected entitlement-only and reverted keys, covered 3,354 schedules | Bounded reduction. The archived search duplicates B, while the public seed demonstrates A |
| Campaign enumeration · **DONE** | `engine/campaign.mjs`, `engine/identity.mjs`, `tests/night/integrity.test.mjs` · `c0ebbaa`, `bc402cb` | Partition zero passed for shared 107,328, split 334,848 and boundary 107,328 histories. Invalid receipts, incomplete events and substituted schedules rejected | 549,504 sample histories across three families. Full space was not executed |
| Night runner · **PARTIAL** | `engine/night.mjs`, `engine/frontier.mjs` · `b8ba7a1`, `c0ebbaa`, `bc402cb` | Two real smoke rounds at `bc402cb` completed 214,656 histories in 18.833 seconds. Fresh timing and fault tests passed | Runs the checked-in key separately from candidate generation. Needs stronger closure evidence and sustained operation |
| Run isolation and release · **DONE** for campaigns | `engine/runs.mjs`, `engine/release.mjs`, `engine/identity.mjs` · `c0ebbaa`, `bc402cb` | Tests reject concurrent writers, unsafe IDs, stale manifests, mismatched dependency links and attempts to reopen closed runs | Linux flock, exact origin URL, local Tirion installation and host-specific AC path. The repair supervisor has a different lifecycle |
| Persistence and checkpoints · **DONE** for tested process boundaries | `engine/store.mjs`, `engine/team.mjs`, `engine/frontier.mjs` · `c15155d`, `c0ebbaa`, `bc402cb` | Five kill tests passed around partition, checkpoint, progress and result publication. Torn event records and contradictory receipts held | Per-file flush and rename, separate JSONL appends. No directory fsync, multi-file transaction or power-loss guarantee |
| Evidence and reports · **PARTIAL** | `engine/store.mjs`, `engine/night.mjs`, `runs/milestone/`, `runs/qualification/`, `runs/launch/` · `b8ba7a1`, `d32e10a`, `50c9442`, `f79f96e` | Archived drill and receipt consistency checks passed. Campaign events, progress, report and result exist for short runs | No qualifying log. Some failure reasons are terminal-only. No read-only UI projection |

### Sponsor work and integration

| Scope and status | Source and relevant commits | What passed or was observed | Boundary and remaining work |
| --- | --- | --- | --- |
| Genuine Tirion edits · **DONE** for recorded runs | `sponsors/tirion.mjs`, `engine/artifacts.mjs`, `engine/repair.mjs` · `6e2cc82`, `cd1c26c`, `c15155d`, `1d90d6b` | [Recorded invocations](../../runs/milestone/events.jsonl) show completed writes to two files, tool counts and accepted hashes. Contract agrees with both checked-in files. A further `50c9442` drill passed | Archive checks corroborate saved records. A fresh agent session for the handoff revision is unverified |
| Candidate validation · **PARTIAL** | `engine/artifacts.mjs`, `engine/repair.mjs`, `engine/verification.mjs` · `c15155d` | Key whitelist rejects the seeded key. Two audit probes showed the validator accepts a newline after `return` and a structurally valid test with an unrelated cent amount | A validator acceptance alone cannot establish a valid patch. Bind exact bytes, amount, provenance and diff to the independently tested candidate. No direct remote promotion |
| Omega, Cartographer and Investigator · **DONE** for recorded handoffs | `sponsors/omega.mjs`, `engine/team.mjs`, `engine/repair.mjs`, `engine/frontier.mjs` · `6e2cc82`, `c15155d`, `c0ebbaa` | Archive verified role outputs, tool journal and restored checkpoint. The Investigator’s proposed delivery identity was rejected by the deterministic probe. The campaign roles selected and reviewed real batches | Local Ollama required. Handoff completion checks for repair need stricter validation than the workflow status alone |
| Task control and trust · **PARTIAL** | `engine/team.mjs`, `engine/repair.mjs`, `engine/artifacts.mjs` · `c15155d` | Fixed workflow, structured choices, model roles with no tools, narrow file tools and at most two attempts per file observed | Explicit task ownership and decision history, untrusted-output rejection, bounded service retries and durable operator stop remain |
| Sonar main and GitHub · **DONE** for historical SHA only | `sponsors/decision.mjs`, `sponsors/gate-url.mjs`, `sponsors/sonar.mjs`, `tests/sonar.mjs` · `25e5163`, `7726173`, `cd1c26c` | [Main receipt](../../runs/sponsor-spike/sonar-main.json) at `6e2cc82` shows four passing conditions, zero new lines and ten overall security findings. PR #1 failed on `25e5163` and passed on `7726173`. Offline contradictions rejected | Those verdicts apply only to their recorded SHAs. Final main needs a new analysis |
| Candidate revision and PR check · **PARTIAL** | `sponsors/sonar.mjs`, `engine/night.mjs`, `tests/night/sonar.test.mjs` · `c0ebbaa`, `bc402cb` | Four offline tests passed. The [launch report](../../runs/launch/50c9442.md) records PR #1 at `cd1c26c` with v2 analysis, scoped gate and check. A mismatched checkout was rejected | Refund candidate verdict **BLOCKED** on authorized publication, an exact open PR and service access. No binding of generated repair bytes to a later checkout |
| Authentication · **PARTIAL** | `sponsors/sonar.mjs`, `.env.example`, `runs/launch/50c9442.md` · `bc402cb`, `f79f96e` | Earlier separate Bearer probe validated EU account and project access. The legacy PR component selector still returned 404. Baseline reader uses public requests with timeout and redirect refusal | Authenticated reader, bounded retries, validation and secret-safe errors are unfinished. No credentials are distributed |

### Reliability, frontend and documentation

| Scope and status | Source and relevant commits | What passed or was observed | Boundary and remaining work |
| --- | --- | --- | --- |
| Repair SIGKILL and reuse · **PARTIAL** | `engine/repair.mjs`, `runs/milestone/before-kill.json`, `runs/milestone/checkpoint.json` · `c15155d`, `b8ba7a1`, `f79f96e` | Worker 65500 died during verification. Worker 66375 reused both edits, passed 3,354 schedules and then 107,328 histories. Newer rehearsal at `50c9442` also passed | Single latest pointer, no exclusive repair lock, no explicit ID on repair resume, unresolved edits hold. No unattended recovery proof at the final revision |
| Campaign idempotency · **DONE** for tested cases | `engine/frontier.mjs`, `engine/runs.mjs`, `tests/night/recovery.test.mjs`, `tests/night/crash-worker.mjs` · `c0ebbaa`, `bc402cb` | Two reconciliations preserved one completion in tests. [Real recovery](../../runs/qualification/verification-bc402cb.json) at `bc402cb` reused the byte-identical receipt once for 107,328 histories, zero qualification credit | Uncommitted work can repeat. Prove genuinely new work after recovering an already completed campaign checkpoint |
| Qualification · **UNVERIFIED** | `engine/night.mjs`, `engine/release.mjs`, `docs/qualification.md` · `c0ebbaa`, `bc402cb` | Tests held short, empty, resumed, exhausted, low-space, AC-loss and clock-gap conditions. A deterministic crash fixture supplies simulated elapsed time | Baseline `closeRun` trusts caller-supplied totals and time after normal-path checks. Require complete evidence on closure itself. No six-hour result |
| Host stability · **BLOCKED** | `runs/launch/50c9442.json` · `f79f96e`. Separate `runs/qualification/` records at `281f764`, `f0e3867`, `2b7817e` | Storage reached 41.16 GiB available after rehearsal. Two load timeouts preceded a successful retry. Separate width-six cold and warm samples each checked 643,968 histories in 151.253 and 51.126 seconds respectively | Cold swap reached zero. A later 73-sample occupied-host survey found zero free swap three times without a new worker. Third quiet run pending. No demonstrated leak or sustained stability |
| Browser demo · **DONE** | `src/main.tsx`, `src/routing.ts`, `src/Incident.tsx`, `src/Execution.tsx`, `src/Views.tsx`, `src/ui.tsx`, `src/data.ts`, `src/style.css`, `src/replay.css`, `src/views.css` · `36bcff1`, `d0e632b`, `ede747c`, `471a2ba` | Existing Playwright and axe checks passed for the seven fixture views. Keyboard controls, navigation and review preferences exercised | The demo groups events and uses EV-06. It reads no live agent data |
| Run-backed workbench · **MISSING** | `vite.config.ts`, `src/data.ts`, `src/Views.tsx` · inspected at `f79f96e` | Inspection found fixture imports and no evidence endpoint. Browser tests exercise fixture behavior | Add read-only run history, execution, incident, verified patch, cloud, recovery, readiness and linked handover |
| Human authority · **PARTIAL** | `docs/001-developer-controlled-evolution.md`, `src/Views.tsx` · `975d8eb`, `36bcff1`, `cfe7314` | Browser confirmation leaves release unchanged. No agent-side merge or activation path found | ADR is proposed. Durable review evidence and operator stop are missing. Keep merge and activation external |
| Documentation · **PARTIAL** | `README.md`, `ARCHITECTURE.md`, `PRODUCT.md`, `DESIGN.md`, `INTERACTION_SPEC.md`, `MOTION_SPEC.md`, `UI_ACCEPTANCE.md`, `STATE.md`, `PLAN.md`, `docs/qualification.md`, `docs/sponsor-spike.md` · `975d8eb` through `f79f96e` | Reviewed against scripts, source and archives. The baseline README listed 22 night checks. The main handoff corrects the count to 26. Earlier run reports are version-specific | Refresh final installation, ownership, configuration, qualification and presentation materials after implementation. No final video, feedback receipt or submission proof in Git |

## Preserved working files

The 18 paths below came from the working tree at intake. Their unfinished edits remain local on `codex/preserve-refund-wip` at `f27f137` and are excluded from main. The five additions were untracked. The snapshot is **PARTIAL**. No completed baseline module, test or reviewed evidence depends on it. The teammate can work from the public checkout without inspecting the snapshot. If any draft work is later shared, review it file by file before reuse.

| Group | Modified paths | Added paths | Review finding |
| --- | --- | --- | --- |
| Configuration and integrations | `.gitignore`, `sponsors/omega.mjs`, `sponsors/sonar.mjs`, `sponsors/tirion.mjs` | `sponsors/config.mjs` | Token destination guards, retry and narrowed logs need adversarial tests. No current live verdict |
| Task and repair | `engine/team.mjs`, `engine/repair.mjs`, `engine/runs.mjs`, `engine/frontier.mjs` | `engine/control.mjs` | Directly passing the archived finished checkpoint to the draft validator raised an assertion. Omega’s generated `run_…` ID differs from the logical step `plan`. Preserve validation while comparing the correct fields |
| Patch and review | `engine/artifacts.mjs`, `engine/verification.mjs` | `engine/proposal.mjs`, `engine/review.mjs` | Draft diff, provenance, incident and operator review need integration tests for tampering, recovery and clean checkout binding |
| Qualification | `engine/night.mjs`, `engine/release.mjs`, `tests/night/crash-worker.mjs` | None | Additional closure and stop checks are unqualified. The crash fixture supplies synthetic evidence |
| Planning | None | `docs/implementation.md` | Draft checklist. Use the [teammate roadmap](TEAMMATE_ROADMAP.md) for current ownership |

The separate draft export passed all 26 existing night tests with the same installed dependencies. Those tests do not exercise its new validator against real Omega node IDs. The direct probe above failed even with the archived input and matching decision options. Treat the draft as reference material only.

The incoming teammate owns development going forward. Historical owner assignments and launch commands in earlier reports are retained for context. No next implementation sprint is assigned to Ashwath.
