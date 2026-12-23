# Sponsor integration spike

This guide covers the original comparison helper. For the later payment worker, see the [refund repair and recovery drill](../runs/milestone/README.md). The two archives use different workflows, checkpoint formats and verification commands. The [project state](history/STATE.md) lists the scope of each result.

## Result on 20 December 2026

**Tirion and Omega passed the scoped drill.** The two roles used real local inference against the eight seeded events in [the workbench fixture](../src/data.ts). No live payment service, autonomous overnight run or pull request was involved. SonarQube Cloud subsequently analyzed the code on main, including the Tirion-authored helper.

The [recorded combined run](../runs/sponsor-spike/events.jsonl) took 44.627 seconds. Timestamps in the log are UTC.

| UTC | Evidence |
| --- | --- |
| 09:47:53.904 | The supervisor started the drill. Omega's Cartographer chose EV-06, where the original had posted 600 cents and the candidate 300. |
| 09:48:18.096 | Tirion's first headless session exited successfully but [its draft](../runs/sponsor-spike/rejected.mjs.txt) exported the wrong function name. The independent import failed. |
| 09:48:35.509 | The one permitted correction produced [the accepted helper](../runs/sponsor-spike/divergence.mjs.txt). All five checks passed. Tirion reported two internal tool errors during that correction. The terminal result was successful, with no approval bypass or degraded sandbox. |
| 09:48:35.526 | Omega [checkpointed](../runs/sponsor-spike/before-kill.json) completed input, selection and edit. The next node was `inspect`. |
| 09:48:35.558 | The supervisor received an in-flight signal from the inspection tool and killed worker 111885 with SIGKILL. |
| 09:48:37.625 | Worker 113148 loaded the checkpoint and called Omega's resume API. Omega assigned a new workflow run ID. The selected record and completed edit retained their original identities. |
| 09:48:38.531 | The worker verified the saved file digest, reran the independent checks, compared two delivery IDs and the Investigator classified entitlement A as duplicated. The [final checkpoint](../runs/sponsor-spike/checkpoint.json) has no pending nodes. The supervisor verified both roles ran exactly once. |

## SonarQube Cloud on main

On 20 December 2026, the [analysis-specific gate](https://sonarcloud.io/api/qualitygates/project_status?analysisId=c6b251af-59b9-4d97-8ca7-537cc059b7e4) returned **OK** for [6e2cc82](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/commit/6e2cc82e1cc9e911ec7bf97e32f7d6e2fcdcf2fa). The [GitHub check](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/156211509984) succeeded for the same SHA. The earlier docs-only scan returned `NONE`.

The [receipt](../runs/sponsor-spike/sonar-main.json) records 4,641 lines across 18 files. All four new-code conditions passed. Sonar reported **0 new lines**, 10 security findings and one code smell overall. The commits predate the first analysis baseline. Automatic analysis supplied no coverage figure. Treat the gate and the open findings as separate evidence.

Run `npm run spike:sonar` with Node 24 and internet access. The [reader](../sponsors/sonar.mjs) uses the public APIs without credentials. Supply an expected full SHA with `npm run spike:sonar -- <sha>` to reject a different remote main. The command reads the latest main analysis, requests its gate by ID and checks the SonarQube GitHub App result for the same revision. It reads the head and analysis again to catch changes during verification. Missing, stale or contradictory evidence exits nonzero. It never pushes or merges. A main result cannot authorize a PR.

[Headless Tirion](../runs/sponsor-spike/sonar-tirion.json) wrote the [decision function](../sponsors/decision.mjs). The initial draft accepted missing evidence and rejected the valid case. Independent checks rejected that draft. Run `node tests/sonar.mjs` to replay the saved result offline and test the corrected guards against stale revisions, conflicting verdicts and missing evidence.

## Pull request check

[PR #1](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/1) exercises automatic analysis on fresh code. At `25e5163`, [GitHub reported a failed gate](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/156287737842). The [saved PR response](../runs/sponsor-spike/sonar-pr-failed.json) records 188 new lines and three security issues. The PR head was checked against the commit in SonarQube's pull request list before and after collecting the gate, measures and issues.

The follow-up uses a fixed GitHub check path, [validates the analysis ID](../sponsors/gate-url.mjs) before adding it to the fixed SonarQube URL and emits a fixed failure message. [Tirion](../runs/sponsor-spike/sonar-tirion-fix.json) wrote and corrected the URL helper. The test rejects arrays, malformed IDs and additional query parameters. At `7726173`, the [GitHub check passed](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/156288483483) and [SonarQube measured 215 new lines with zero new issues](../runs/sponsor-spike/sonar-pr-passed.json). Both PR receipts are snapshots. Check the PR's **Checks** tab for the result on its current head.

## Recovery recheck after the SonarQube findings

The original main scan flagged paths, command arguments and logging in the spike. The PR restricts worker startup, local run selection, console output and the Bubblewrap executable. A first retest stopped before the planned kill because the model tried to run `npm test` in the one-file workspace. The integration now allows only three file tools and leaves execution to the independent checker.

In the [fresh run](../runs/sponsor-spike/recheck.jsonl), Tirion corrected the missing export in one retry. Both calls completed with zero tool errors. At 16:28:29 UTC the supervisor killed worker 28085 during inspection. Worker 30936 reused the selected event and the same artifact digest. The run passed at 16:28:34 UTC. The offline check verified the local checkpoints and journal. Only the event log from this retest is published. A subsequent main scan is needed to confirm the remaining overall findings.

## Reproduce the spike

Use Node 24, npm, Linux x86-64 with Bubblewrap installed at `/usr/bin/bwrap`, and Ollama running locally on its default loopback port. This run used Ubuntu 26.04, Node 24.21.0, Ollama 0.40.2, Gemma 4 `gemma4:e2b-it-q4_K_M`, Omega 1.8.1 and Tirion 0.5.0.983. The sandbox mounts the host's `/usr/lib` and `/usr/lib64`. Other layouts need separate validation.

Install dependencies with `npm ci`. Have the local model available in Ollama. Set `SPIKE_MODEL` to select a different locally installed model that supports tools, structured output and disabled reasoning. Results may vary with the model. For a fresh checkout, follow the [Tirion installation guide](https://www.tirioncode.com/reference/getting-started/install/) and set `TIRION_BIN` to its absolute executable path. This checkout defaults to a private copy in `.proofshift/bin/tirion`. The [pinned Linux release](https://github.com/tirioncode/tirion/releases/tag/v0.5.0.983) archive matched SHA-256 `1f6485f557e6669a2d766d57c0500490cc8fe2ecbd40a606ba7b7773d5b0529e`.

| Command | Effect |
| --- | --- |
| `npm run spike:sonar` | Read the live SonarQube gate for remote main and verify its GitHub check. |
| `npm run spike:verify` | Check the archived evidence using Node alone. No inference or code execution from the archive. |
| `npm run spike:tirion` | Request a fresh edit with stdin closed. Verify the candidate in isolation. |
| `npm run spike:omega` | Run two real Omega agents with the checked-in helper. Force a crash and resume. |
| `npm run spike:crew` | Run both integrations together. Generate the helper as an Omega tool step, checkpoint it, kill the worker and verify reuse. |
| `npm run spike:verify -- .proofshift/omega-xxcJXi` | Verify a local combined drill. Replace the example directory with the one printed by that run. |

Each fresh run uses a new directory under ignored `.proofshift/`. The supervisor sends the phase and directory to its worker over IPC. It rejects direct CLI worker arguments. The [directory guard](../sponsors/run-directory.mjs) selects an existing, non-symlink `.proofshift/omega-XXXXXX` directory. Only the bundled archive and local Omega runs are supported by the offline verifier. Terminal output contains timestamps, event names, process IDs and run paths. Keep the detailed local journal and checkpoint private until reviewed. The integration never pushes, opens a PR or changes the workbench fixture. The archived files are copies from the combined drill. The journal is newline-delimited JSON and the two source snapshots use a text suffix. The accepted bytes also match [the helper used by the runner](../sponsors/divergence.mjs).

## Boundaries and failure behavior

- [The headless wrapper](../sponsors/tirion.mjs) uses [Tirion prompt mode](https://www.tirioncode.com/reference/automate/headless/) with workspace access, a file-tool allowlist (`read_slice`, `write_file`, `apply_patch`), fail-on-ask, a bounded timeout and [local offline inference](https://www.tirioncode.com/reference/models/local-and-offline/). It creates a private temporary home because Tirion refused storage under the group-writable project directory. No project permissions were changed. The tool accepts one regular file. [Independent checks](../tests/divergence.mjs) run with a separate network namespace and a read-only candidate. A missing named export gets one correction. Other failures stop the drill.
- [The Omega workflow](../sponsors/omega.mjs) uses the published Future AGI packages and the [checkpoint pattern from cookbook 39](https://github.com/future-agi/omega/tree/main/examples/cookbook/39-crash-safe-workflow). The checkpoint callback flushes a temporary file and renames it. A separate [tool journal](../runs/sponsor-spike/journal.jsonl) records the edit as started and succeeded under the same step ID. The read-only inspection retains its interrupted start in the journal. Omega retries that read without rewriting its original journal entry. The event log and final checkpoint show its completion.
- A single edit intent prevents an ambiguous invocation from being submitted again in the same run directory. The two Tirion sessions belong to the initial edit and its bounded correction, both before the kill. A crash during an edit itself still requires reconciliation. The drill targets a worker process, not a host power failure or concurrent supervisors.
- [The offline verifier](../tests/spike-evidence.mjs) checks consistency of the saved records and file digests. It cannot independently authenticate who produced the files. The replay validates a small comparison helper, not a complete business oracle. The live SonarQube check is a separate operation from the recorded Omega drill.
