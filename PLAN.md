# ProofShift delivery plan

**21 December 2026 · All times IST**

The [current state](STATE.md) records completed work. The [deadline audit](docs/deadline-audit.md) retains the original estimates, responsibilities and risk register. The windows below are team targets.

## 1. Prepare the qualification run

**21 December, target 15:00 · Launch on hold.** The [launch report](runs/launch/50c9442.md) and [JSON evidence](runs/launch/50c9442.json) record the candidate, machine measurements, owners and remaining blockers. Follow the [run protocol](docs/qualification.md) from a clean checkout.

- [x] Require passed, complete and correctly identified campaign receipts. Recheck restored Omega output and retain all three sample totals.
- [x] Pin the checkout, tree, dependency and artifact digests, model, tools, environment and campaign configuration. Keep each generated manifest in its own ignored run directory.
- [x] Isolate runs and reconcile interruptions. Five process-kill tests passed. A real Omega recovery reused a saved receipt and counted it once.
- [x] Complete a fresh two-campaign smoke on `bc402cb` and a separate real Omega interruption immediately after receipt publication. Verify the original receipt, one completion and zero qualification credit in [the reviewed results](runs/qualification/verification-bc402cb.json).
- [x] Verify main separately. Match a live PR component to the v2 analysis status, scoped gate, analysis-specific gate and GitHub check on spike PR #1. Exercise exact checkout matching and contradictions with fixtures.
- [x] **Publication · Ashwath.** Verified a clean four-commit fast-forward from `cfe7314` to the reviewed `50c9442` candidate. The exact push command and draft PR description are prepared. Publication remains unauthorized.
- [x] **Authentication · Ashwath.** Verified EU Bearer authentication and project Browse access. The old PR component ID returned 404 after authentication. Continue to use the PR-specific v2 analysis and both gate views. Protect the local token and handle its 28 December expiry.
- [x] **Repair · Udbhav.** Collected fresh [repair rehearsal evidence](runs/launch/50c9442.md#full-repair-rehearsal) for `50c9442`. Two genuine edits survived interruption, the oracle rejected the defective and overbroad keys and the resumed process completed another independent batch.
- [x] **Machine check.** Available space reached 41.16 GiB after rehearsal, above the 8 GiB target. No cleanup was necessary. One six-partition Omega cycle passed after an earlier failed load.
- [ ] **Ashwath** needs explicit authorization before publishing and opening a refund draft PR. Confirm both remote refs first. Check the published number, repository, current base, head, checkout, analysis ID, exact conditions and GitHub check. PR #1 and main cannot substitute for the refund check.
- [ ] **Udbhav** should repeat unattended cold and warm starts on a quiet host. The first exercise recorded two 60-second disconnects and free swap reached zero. Demonstrate stable pressure and timely model responses under the intended load. Leave occupied swap enabled.
- [ ] **Both** should confirm AC, lid behavior, sleep protection, network, no pending restart or prompts, and at least 8 GiB available after the final rehearsal. The runner's 7 GiB admission minimum is lower than this sprint's readiness target.
- [ ] If a different commit is selected, including later documentation, rebuild its identity and repeat the relevant release rehearsal and exact cloud checks. Keep all earlier evidence.

**Exit evidence** includes the exact release and live cloud receipts, an isolated run directory, successful preflight and repair, sample throughput and a machine with sufficient headroom. Keep qualification stopped while any launch blocker remains.

## 2. Run uninterrupted qualification

**Start only when the checks above pass. The planning backstop is 21 December at 22:00.**

- [ ] Record the start time, monotonic clock, revision, model and configuration. Keep the original UTC event stream, agent handoffs, partition receipts and progress snapshots.
- [ ] Complete at least six consecutive unattended hours of useful work. Target seven hours. The current runner stops after a completed round beyond six hours plus one minute. Account for that behavior before selecting the target duration.
- [ ] Reconcile distinct completed partitions with the report. Document retries, failures, gaps and work remaining. Close the run and preserve a checksum manifest before starting the recovery exercise.

If the run is interrupted, preserve that attempt and start a fresh uninterrupted window. Never add time from a resumed run to a prior interval.

## 3. Demonstrate recovery under load

**Target 22 December at 20:00 through 23 December at 03:00.**

- [ ] Use a separate checkout, run ID and state directory. Keep the qualification archive unchanged.
- [ ] Persist the witness, repair, test, exact revision and next verification step. Capture the worker PID and operation counts. Force termination during verification and resume from this run's checkpoint.
- [ ] Compare before and after receipts. Show the same candidate, no repeated edit or publication, completed verification and at least one new independent batch.
- [ ] Reconcile the handover with the event log and verify the original qualification checksums. Report recovery and qualification separately.

## 4. Package the submission

**23 December · reserve 07:00–14:00 for a fresh qualification attempt if needed. Target handoff by 19:00.**

- [ ] Publish reviewed evidence with run IDs, revision links, elapsed time, distinct work counts and reproduction steps. Exclude credentials, private runtime directories and unrelated logs.
- [ ] Verify the final main commit and its matching cloud verdict. Check repository access, README, AI assistance disclosures, environment example and all judge-facing links.
- [ ] Record a demo of at most 180 seconds covering the duplicate refund, agent handoff, recovery, rejected fix, corrected ledger and uninterrupted run. Confirm playback, sponsor feedback and submission receipt.

**If time permits**, link the Moth handover to real run records and present one evidence-backed improvement for developer review. Keep activation disabled. Live workbench ingestion, GraphRAG and the full [release protocol](docs/001-developer-controlled-evolution.md) remain outside the qualification path.
