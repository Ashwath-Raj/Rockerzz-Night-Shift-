# ProofShift handoff for Udbhav

**21 December 2026 · Ashwath → Udbhav · Team Rockerzzz**

This archived handoff describes preparation for the completed [22 December qualification](../../runs/qualification/qualification-GwFlah/README.md). Follow the current [operator guide](../TEAM_RUN.md) for any separately authorized run.

**Udbhav owns the run. Ashwath owns the next code changes and submission.** The goal is **one uninterrupted six-hour session** with verifiable logs. If the run is blocked, capture the first failure and last successful step.

**[Open the step-by-step setup guide](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/blob/63d040775896c0d03a11699c0ae8b38454aaa537/docs/TEAM_RUN.md)** · [Tested release](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/tree/63d040775896c0d03a11699c0ae8b38454aaa537) · [Event deadline, 23 December at 11:59 PM IST](https://www.wemakedevs.org/hackathons/nightshift/schedule)

Reserve **seven hours after setup and rehearsal**. Please return results as soon as the run finishes so we have time to review them.

## What happened

ProofShift checks whether retrying a refund can pay someone twice. In the demo, refund A succeeds, but its acknowledgement gets lost. The retry uses a different delivery ID and pays A again. The faulty worker posts 800 cents against 500 cents of approvals. The fix pays each approved refund once. All payments are simulated.

- [PR #20](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/20) tightened the checks on saved edits, Omega checkpoints, progress and recovery. Moth now links its handover to the records behind it. We fixed two sorting issues flagged by Sonar and reran the checks.
- [PR #21](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/21) added cross-platform setup, power checks and a log collector. Both [Linux architectures](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/actions/runs/50862422316) passed all 238 tests, and [Sonar passed on the merged revision](https://sonarcloud.io/api/qualitygates/project_status?analysisId=e5e707c4-090d-41c2-a3ac-cd0c0f396607). [Windows](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/actions/runs/50862422249) and [macOS](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/actions/runs/50862422125) passed smaller compatibility checks. We still need real laptop results.
- A busy development machine passed preflight but nearly exhausted swap, so the team moved the live run to a dedicated machine. **No six-hour job was started or queued.** An earlier drill recovered one worker. The separate full-program restart is still pending.

## What to give your agent

Copy this block into your agent on the machine that will do the work.

```text
Read https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/blob/63d040775896c0d03a11699c0ae8b38454aaa537/docs/TEAM_RUN.md
Use the GitHub main release 63d040775896c0d03a11699c0ae8b38454aaa537.
Follow sections 1–6. Start with a fresh clone in Linux home. Record the machine,
source, tool versions and test results. Stop if main moved or a check fails.
Run cold smoke, warm smoke and the worker drill one at a time. Save every ID.
After all checks pass and I confirm this machine is reserved, start exactly
one real qualification in a persistent terminal. Leave it unattended.
Do not edit source, bypass checks, restart the job, queue retries or submit.
When the process exits, verify that exact ID and return the reviewed results.
If it fails, preserve the attempt and report the first error without secrets.
```

## What to do on your machine

1. **Choose your setup.** Use Ubuntu 24.04 in WSL2 on Windows, an Ubuntu Lima guest on Mac, or native Ubuntu on Linux. Follow [sections 1–3](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/blob/63d040775896c0d03a11699c0ae8b38454aaa537/docs/TEAM_RUN.md#1-open-the-linux-environment). Clone **main**. Use this note for run instructions and the pinned guide for setup. The older `HANDOFF.md` covers development tasks.
2. **Check the baseline.** Confirm `git rev-parse HEAD` prints `63d040775896c0d03a11699c0ae8b38454aaa537` and `git status --porcelain` is empty. Expect 238 tests with zero failures or skips. In the refund demo, the duplicate at event 8 is intentional. Both `correct` and `distinct` should pass.
3. **Rehearse.** Follow [section 4](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/blob/63d040775896c0d03a11699c0ae8b38454aaa537/docs/TEAM_RUN.md#4-rehearse-separately). Record two `smoke-passed` IDs and one worker drill ID. Check that Omega resumed verification, retained both Tirion edits and completed a fresh batch. Stop for model disconnects, heavy swapping, clock jumps or missing power readings.
4. **Start once.** Keep AC connected, lid open, sleep disabled for the session, network stable and at least 8 GiB free after rehearsal. Leave Ollama and any power bridge open. Close competing workloads. In the prepared Ubuntu terminal run `bash scripts/team.sh qualify-check`. After it passes, follow [section 5](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/blob/63d040775896c0d03a11699c0ae8b38454aaa537/docs/TEAM_RUN.md#5-only-the-designated-operator-starts-a-qualification) to start the job below. Save the printed `qualification-XXXXXX` ID.

```bash
node --env-file-if-exists=.env.local engine/night.mjs qualify main
printf 'Qualification exit code = %s\n' "$?"
```

Let the process finish its round after six hours plus one minute. **Do not stop it at the six-hour mark.** No prompts, edits, restarts or deliberate interruptions. A full-program restart demonstration needs a separate run and a different ID.

## Collect the logs and send them back

After the original process exits, save the printed exit code and final result line. Keep the checkout, model service and configuration intact. In the same terminal run

```bash
read -rp 'Paste the qualification ID: ' RUN
bash scripts/collect-run.sh verify "$RUN"
```

A pass requires `window-complete`, `qualified: true`, `integrity: verified` and a successful collector exit. Check the timeline for gaps. If the process or verification failed, run `bash scripts/collect-run.sh preserve "$RUN"` once all writers have exited. Keep the failed attempt separate. If no ID was created, send the failed command and its first error.

**Send the completed template to Ashwath privately**, plus reviewed copies of `verification.json`, `moth/report.md`, `moth/references.json` and `SHA256SUMS` when available. For a failure, include a redacted log excerpt around the first error. Keep the original `runs/local/<ID>/`, `.proofshift/logs/`, drill records and collector backup on your machine. Never post raw logs, `.env.local`, tokens or personal paths to GitHub.

```text
Machine / OS / WSL2 or Lima version / CPU / RAM / free disk =
Git SHA / Node / npm / Tirion / Ollama / model =
Tests passed, failed, skipped / refund demo =
Cold smoke ID and duration / warm smoke ID and duration =
Worker drill ID / edits reused / new batch =
Preflight and Sonar result =
Qualification ID / UTC start and end / duration / exit code =
Completed rounds / histories checked / gaps or interventions =
Verification verdict / SHA256SUMS digest =
Peak memory or swap pressure / first error / what slowed down =
```

Leave the code and original evidence unchanged for review. Keep submission and any public uploads separate from this run.
