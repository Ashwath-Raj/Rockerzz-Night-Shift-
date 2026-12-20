# ProofShift delivery plan

**20 December 2026 · All times IST**

The [current state](STATE.md) records completed work. The [deadline audit](docs/deadline-audit.md) retains the original estimates, responsibilities and risk register. The windows below are team targets.

## 1. Prepare the qualification run

**Next milestone · 21 December, target 15:00.** The replay, oracle, bounded verifier and short recovery drill are available. Close these gaps before committing the machine to a long run.

- [ ] Pin the checkout, model, configuration and artifact digests in a reproducible release record. Make startup and resume reject a mismatch. The current `release.json` lookup alone cannot establish this.
- [ ] Obtain a SonarQube verdict and GitHub check for the exact candidate SHA. Record which finding influenced campaign selection. Keep remote main's result separate and repeat the check if the candidate changes.
- [ ] Give each attempt a unique run ID and evidence directory. Preserve interrupted attempts. Ensure a restart reuses the saved revision, receipts and progress without combining separate intervals.
- [ ] Rehearse the [refund repair drill](runs/milestone/README.md#run-a-fresh-drill) and a two-campaign smoke test on the intended revision. Confirm that the defective key fails, the corrected key passes, an overbroad key fails and both accepted edits survive recovery.
- [ ] Check AC power, suspend settings, network, free disk space, measured storage growth and remaining distinct work. Confirm unattended operation without prompts.

**Exit evidence** includes the pinned revision, exact cloud check, preflight output, fresh recovery receipts, sample throughput and an isolated run directory. A launch stays on hold while any revision is ambiguous.

## 2. Run uninterrupted qualification

**Start as soon as the checks above pass. The planning backstop is 21 December at 22:00.**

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
