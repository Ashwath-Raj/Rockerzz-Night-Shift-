# Six-hour qualification

**Completed 22 December 2026 on `63d0407`.** [qualification-GwFlah](qualification-GwFlah/README.md) checked 493,265,664 simulated histories over 448 campaigns in 6 h 2 min. [Event log](qualification-GwFlah/events.jsonl) · [Closing record](qualification-GwFlah/result.json) · [Morning report](../../REPORT.md). Run `npm run evidence` to reconcile the public extract. The later hosted repair and recording tools are outside that window.

## Historical readiness checks

**20 December 2026, 23:49 IST · HOLD.** The local checks passed. The refund candidate lacks a matching PR verdict and the machine fell 0.94 GiB short of the qualification launch threshold. No six-hour attempt started.

The [reviewed evidence](verification-bc402cb.json) identifies implementation commit `bc402cb527adb91918433a70e47dd79a1bbd4c57` and tree `e594cbaee1d9157cc3aefee9c1c3b9966f9361a4`. Both short runs used release digest `c8e67847e77f3921b2696d138175033d6563efdcc216379f23c63d62fdead6d9`. Raw manifests and journals remain in ignored `runs/local/<id>/` directories. The documentation checkpoint changes the tree. Rebuild the release and verify the exact checkout before any new attempt.

## Launch decision

| Check | Observation | Decision |
| --- | --- | --- |
| Candidate | The public branch remained at `cfe7314` with zero Sonar checks. At 23:47 the only open PR was [spike #1](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/1). | **Blocked.** After authorized publication, require the exact refund PR, base, head, checkout, analysis gate and matching GitHub check. |
| PR integration | The [v2 analysis status](https://api-docs.sonarsource.com/content/cloud/v2/analysis-external/other/getanalysisstatuses) for the spike PR component gave analysis `d12f875e-d7c3-4922-9653-40f1426dd9f5`. The [analysis gate](https://sonarcloud.io/api/qualitygates/project_status?analysisId=d12f875e-d7c3-4922-9653-40f1426dd9f5) and PR gate matched on all five passing conditions. The [GitHub check](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/156290708020) matched head `cd1c26c` and base `6e2cc82`. | The public API path worked without a token. This was a remote metadata probe only. The checkout binding was exercised with fixtures. |
| Main | The [main check](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/156211509984) and [analysis gate](https://sonarcloud.io/api/qualitygates/project_status?analysisId=c6b251af-59b9-4d97-8ca7-537cc059b7e4) agreed for `6e2cc82`. Main reported zero new lines, ten overall vulnerabilities and one code smell. | Passed for main only. The vulnerability count suggested starting with boundary. |
| Disk | The initial smoke event recorded 6,503,219,200 bytes available on ext4, or 6.06 GiB. Launch requires 7,516,192,768 bytes. The run floor is 5 GiB. | **Blocked.** The observed shortfall was 1,012,973,568 bytes. Check again before launch. No space was reclaimed. |
| Memory and power | At 23:48:09, 5.49 GiB of 14.43 GiB RAM and 0.92 GiB of 4 GiB swap were available. AC was online. GNOME AC inactivity was `nothing`. | Confirm sustained memory, paging, network, disk growth, AC, lid and suspend behavior at six partitions per campaign. Short samples cannot establish unattended stability. |
| Runtime | Ubuntu 26.04.1 x86-64, Node 24.21.0, npm 11.19.0, Omega 1.8.1, Tirion 0.5.0.983+a793bae22837, Ollama 0.40.2 and `gemma4:e2b-it-q4_K_M`. Linux flock and Bubblewrap present. | Real Omega inference and replay passed. Tirion's version and digest were pinned. The [full repair rehearsal](../milestone/README.md#run-a-fresh-drill) still needs the intended release. |

## Integrated observations

| Run | Observed work | Result |
| --- | --- | --- |
| `smoke-5gCVwh` | `node engine/night.mjs smoke` at 23:47:38 IST. Two Cartographer and two Investigator requests. Boundary 0 then shared 0, each with 107,328 histories and 321,984 posts. | `smoke-passed`. 214,656 histories in 18.833 seconds, about 11,398 histories/s for this short interval. 84 KiB allocated. |
| `smoke-hppyxE` | A separate smoke worker received SIGKILL just after the first receipt rename. There was no partition event or progress file. `node engine/night.mjs resume smoke-hppyxE` restored Omega at audit. | `recovery-complete`. One partition event and one campaign completion. 107,328 histories counted once. Recovery interval 1.440 seconds. 60 KiB allocated. |

The recovery receipt's SHA-256 before and after restart was `9bf7420c554df94fbaee85ef2bef85fca955083e03262ba695645f5c47af8433`. Both runs recorded `qualified: false`. The recovery partition overlaps the fresh smoke. The separate 3,354-history preflights and the recovery add no coverage or time to the fresh smoke.

After closure, a fresh release build, a fresh main verdict and reconstructed frontiers matched both archives. Each closed ID refused another resume. SHA-256 values for all 16 smoke files and 12 recovery files remained unchanged. The [persistence protocol](../../docs/qualification.md#what-survives-interruption) describes the limits of flushed writes and same-directory renames. These process kills do not establish power-loss durability.

## Checks on the clean implementation commit

`CHROME_BIN=/usr/bin/google-chrome npm test` exited 0. The checkpoint verification ran from 23:48:21 to 23:48:54 IST.

| Check | Result |
| --- | --- |
| TypeScript and build | Both TypeScript checks passed. Vite 8.4.4 built 2,235 modules. |
| Refund tests | 17 passed, zero failed or skipped. |
| Night contracts and qualification | 26 passed, zero failed or skipped. Six original contracts, five campaign tests, eleven isolation, release, timing and recovery tests, and four PR decision tests. The three partition-zero samples retained 549,504 histories. |
| Forced interruptions | Five deterministic child-process cases passed with the real store. SIGKILL followed receipt rename, preceded checkpoint rename, followed frontier rename, and occurred on either side of result rename. The separate integrated recovery above used live local Omega. |
| Standalone checks | Sonar decisions, run-directory checks and five divergence checks passed. |
| Browser | Chrome 159 passed workflow, interruption, focus, saved state, reduced motion and both themes at 1440, 1024, 390 and 320 pixels. |
| Additional checks | `npm run spike:verify` passed the archived sponsor drill. Oxlint 1.94.0 found zero warnings or errors across 14 files. Git whitespace checks passed. |

The [earlier evidence](evidence.json) for `c0ebbaa` remains intact. Its original report is available locally with `git show d32e10a:runs/qualification/README.md`. Follow the [delivery plan](../../docs/history/PLAN.md) for outstanding work. No new Tirion repair, overnight run, push or merge occurred.
