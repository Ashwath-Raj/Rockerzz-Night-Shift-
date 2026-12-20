# Machine readiness and verification

**20 December 2026, 23:38 IST · HOLD** — No six-hour attempt started. The following evidence belongs to local implementation commit `c0ebbaaaadb0e694735209322ad9896d1fa52623` on `milestone/refund-replay`, starting from `cfe7314`. The documentation checkpoint comes later. Any subsequent checkout needs its own manifest and cloud verification.

[Reviewed JSON evidence](evidence.json) includes the source tree, main verdict, selected events, complete partition receipts and checksums of private files. The original run directories and generated release manifests remain ignored. [Protocol and recovery rules](../../docs/qualification.md) cover scope and failure handling.

## Launch decision

| Check | Observation | Decision |
| --- | --- | --- |
| Exact candidate | Only the [older spike PR](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/1) was open. The published refund head `cfe7314` had zero Sonar checks. The local checkpoint has no published PR, analysis or GitHub check. | **Blocked.** Obtain an authorized matching PR and rerun the candidate verification on that exact head and base. |
| SonarQube PR binding | The public PR list matched the spike head `cd1c26c`. Analysis history with a PR parameter returned main. The PR component query returned HTTP 401 without a token. | **Blocked.** Validate the authenticated PR component lookup and analysis-specific gate against live data. If the API cannot establish that binding, hold the launch. Candidate positives here used fixtures. |
| Main only | [GitHub check](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/156211509984) and [analysis gate](https://sonarcloud.io/api/qualitygates/project_status?analysisId=c6b251af-59b9-4d97-8ca7-537cc059b7e4) agreed on `6e2cc82`. Gate OK, zero new lines, 10 overall vulnerabilities and one code smell. The vulnerability count suggested boundary first. | Passed for that main SHA only. Candidate remains unverified. |
| Available space | The smoke start recorded 6,376,316,928 bytes free on ext4, or 5.94 GiB. The [existing budget](../../docs/deadline-audit.md) allows 2 GiB of outputs plus 5 GiB free. | **Blocked.** About 1.06 GiB short of 7 GiB at that reading. Recheck before launch. No files were removed to free space. |
| Memory | 14.43 GiB RAM. At 23:38 IST roughly 4.88 GiB was available. Only 5,616 KiB of 4 GiB swap remained free and a short sample showed additional swap writes. | **Needs rehearsal.** Confirm stable memory use at six partitions per round and watch for sustained paging. |
| Power and sleep | AC online. GNOME's AC inactivity action was `nothing`. No dedicated run sleep inhibitor was established. | Short check passed. Verify lid handling, uninterrupted power, suspend prevention and reboot scheduling for unattended operation. |
| Runtime | Ubuntu 26.04.1 x86-64, Node 24.21.0, npm 11.19.0, Omega 1.8.1, Tirion 0.5.0.983+a793bae22837, Ollama 0.40.2 and `gemma4:e2b-it-q4_K_M`. Linux flock and Bubblewrap were present. | Real Omega inference and replay passed. Tirion version and binary were pinned. The new smoke did not perform a repair. Rehearse the full repair on the intended release. |
| Work available | A fresh frontier has 15,610 partitions per family, 499,500 pairs each. At 3,354, 10,464 and 3,354 schedules per pair, the three families cover 8,577,414,000 histories. | Ample work at the short observed rate. Sustained six-hour performance remains unmeasured. |

## Integrated runs

| Run | Evidence | Result |
| --- | --- | --- |
| `smoke-ZuRViu` | 23:36:06–23:36:58 IST. Two Cartographer and two Investigator calls. Boundary 0 then shared 0, each 107,328 histories and 321,984 posts. | `smoke-passed`, 214,656 histories in 52.084 seconds, about 4,121 histories/s including cold inference and final validation. Allocated directory size 84 KiB. |
| `smoke-HHDBgo` | At 23:37:27 IST the harness sent SIGKILL to PID 117136 after the boundary receipt appeared and before progress existed. PID 117238 resumed the same ID with audit next. One partition event and one campaign completion remained. | `recovery-complete`, 107,328 histories counted once. Receipt bytes unchanged. New process interval 3.352 seconds. Allocated size 60 KiB. |

Both runs had a separate 3,354-schedule preflight and closed with `qualified: false`. The recovery partition overlaps the fresh smoke. Never add these counts or time intervals together. Fresh release reconstruction and frontier reconciliation matched both archives. Another resume of each closed ID was rejected.

## Checks run

`CHROME_BIN=/usr/bin/google-chrome npm test` exited 0. The test command now includes `npm run test:night`.

| Check | Result |
| --- | --- |
| TypeScript and production build | Both TypeScript invocations passed. Vite 8.4.4 built 2,235 modules. |
| Refund suite | 17 passed, zero failed or skipped. |
| Night contracts and qualification | 22 passed, zero failed or skipped. Six original contracts, four campaign integrity cases, nine isolation, release, timing and reconciliation cases, and three PR gate cases. |
| Forced interruptions | Five child processes killed after receipt rename, before checkpoint rename, after frontier rename, before result rename and after result rename. All assertions passed. The automated cases use deterministic workflow output and the real store. The separate integrated recovery used Omega. |
| Sonar decisions and run directories | Both standalone suites passed, including stale and conflicting main evidence and invalid paths. |
| Divergence and browser | Five divergence checks passed. Chrome 159 passed workflows, interruption, focus, saved state, reduced motion and both themes at 1440, 1024, 390 and 320 pixels. |
| Additional checks | `npm run spike:verify` confirmed archived checkpoints, Tirion digest and recovery. Oxlint reported zero errors and warnings on 14 files. Git whitespace checks passed. |

The simulator, original repair archive and UI were left unchanged. No six-hour qualification, overnight recovery, new Tirion repair, candidate publication or merge was performed.
