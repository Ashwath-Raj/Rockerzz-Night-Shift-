# Qualification protocol

A fresh process can qualify only one clean revision. The [published six-hour run](../runs/qualification/qualification-GwFlah/README.md) completed on `63d0407`. Use this protocol and recheck the current machine and cloud gates before any new qualification. The [original plan](history/PLAN.md) records the separate recovery exercise.

## Commands and scope

Run from the repository root on the prepared Linux machine. Use Node 24, the locked installation, the local Ollama model, the checked Tirion binary under `.proofshift/bin`, AC telemetry and `/usr/bin/flock`. Public reads need no credentials by default. The [configuration guide](CONFIGURATION.md) describes optional read tokens. If a source denies access, keep the run on hold.

| Command | Meaning |
| --- | --- |
| `node engine/night.mjs smoke` | Create an isolated local run and check two one-partition campaigns with the installed Omega roles. Check main against the local `origin/main` SHA as a reference. The checkout receives no cloud endorsement or qualification credit. |
| `node engine/night.mjs qualify pr NUMBER BASE_SHA` | After launch blockers clear, require the exact open PR for this repository targeting main. Use the full current base commit and check out the PR head itself. Require a verified main baseline and a separate matching candidate verdict. |
| `node engine/night.mjs qualify main` | After launch blockers clear, require the local checkout to equal the current analyzed GitHub main commit. |
| `node engine/night.mjs resume RUN_ID` | Recover the named, interrupted run after its release and preflight checks. Reconcile existing work, complete up to one campaign, or finish an interrupted closure. Every resumed process gets zero qualification credit. |

A second writer cannot start while the directory lock is held. Use the exact printed ID. A new start always allocates a different directory. Never repurpose an old smoke, legacy qualification directory or closed run. The [repair supervisor](../runs/milestone/README.md#run-a-fresh-drill) is a separate workflow.

## Revision and gate evidence

The [release builder](../engine/release.mjs) rejects dirty and untracked source changes. It records the repository, commit, Git tree, tracked-file digest, lockfile, installed modules including symlink targets, key, test, local model tag and digest, Omega versions, Tirion version and binary digest, campaign bounds and environment. The installed-module digest excludes Vite's two transient cache directories. Dependency links must resolve inside the hashed installation and outside those caches. The generated `release.json` lives under the private ignored `runs/local/<id>/` directory. Its SHA-256 covers sorted-key JSON with ordered arrays. A fresh observation must match the full schema and values before resume and before a successful result. The start record binds the ID and release. This detects changed files at those checks. It assumes a trusted local machine and does not continuously attest every instruction or sign the archive.

[SonarQube Cloud PR analysis](https://docs.sonarsource.com/sonarqube-cloud/analyzing-source-code/pull-request-analysis) compares PR code to the target. The [Web API catalog](https://sonarcloud.io/api/webservices/list) lists a branch selector for analysis history. Supplying an unsupported PR parameter there returned main in a live probe.

The [verifier](../sponsors/sonar.mjs) uses these separate sources.

1. Check GitHub's open PR, repository, number, main ref, base SHA and head SHA against the checkout. The [GitHub check](https://docs.github.com/en/rest/checks/runs#list-check-runs-for-a-git-reference) must match the Sonar app, PR link, repository, linked base and head, completion and conclusion.
2. Match the [project PR entry](https://sonarcloud.io/web_api/api/project_pull_requests/list) to the branch, SHA, target and PR URL. Pass its `pullRequestUuidV1` as `branchIds`, with the project key as `projects`, to [v2 analysis statuses](https://api-docs.sonarsource.com/content/cloud/v2/analysis-external/other/getanalysisstatuses). Require exactly one completed result for this project and PR. The PR row supplies the revision. The scoped status supplies the analysis ID. Require compatible timestamps within the GitHub check interval, allowing for second precision. Missing, pending, ambiguous or conflicting results block qualification.
3. Fetch the [quality gate by analysis ID](https://sonarcloud.io/web_api/api/qualitygates/project_status). Compare the complete gate to the PR-scoped response and check the listed status and GitHub conclusion. Read the identity evidence a second time to catch drift. A pass requires nonempty passing conditions. The main analysis must have a distinct ID and match the pinned base. The runner rechecks both receipts before qualification success and on resume. Only the time of observation may change.

`inspectPullRequest` is a remote metadata check. The qualification path calls `verifyCandidate` with the clean release commit as checkout SHA and requires that exact PR head. A smoke records only the main baseline. Public responses are separate snapshots, so this check cannot guarantee that remote state stays unchanged after the last read.

The [campaign verifier](../engine/campaign.mjs) checks each replay against the requested steps, expanded events and approved effects before sealing a partition. The [frontier](../engine/frontier.mjs) requires matching receipts, ordered partition events, a successful audit, consistent final output and the exact previous cursor. Failed or incomplete work cannot supply a count.

## What survives interruption

The [filesystem store](../engine/store.mjs) flushes a unique same-directory temporary file and renames it over one destination. This provides atomic replacement of that file on the tested local filesystem. JSONL events are separate flushed appends. There is no multi-file transaction, directory fsync, replication or guarantee against loss of power, media failure or deliberate tampering. Unpublished temporary files remain for inspection. A torn log, malformed receipt or contradictory checkpoint requires a hold.

| Interruption | Reconciliation rule |
| --- | --- |
| Partition saved before the frontier | Reopen the exact family, partition, start and exclusive end. Check the explicit pass, ordered schedule fingerprint, history and posting totals, run, release, round and digest. Reuse the receipt and complete the missing partition event. Incomplete evidence never advances the cursor. |
| Omega checkpoint replacement | Only the last published checkpoint is eligible. Uncommitted computation can repeat. A finished checkpoint still requires independent validation of input, choices, receipts and totals. |
| Frontier saved before the completion event | Rebuild the committed prefix from checkpoints and receipts, compare every total and append only the missing final event. Never add a replayed event to the stored total. |
| Closing the run | Preserve the closing intent. Only the last atomic `result.json` closes the run. A crash before it forces recovery. An existing result refuses further writes through the runner and its open store handles. Recovery records a separate closing event and never inherits qualification credit. |

## Timing and machine limits

The useful interval starts after preflight. The runner samples AC, available space, wall time and monotonic time during inference and between replay rows. A missed sample beyond 30 seconds, clock reversal or excessive wall/monotonic drift holds the run. Sampling cannot prove the absence of a shorter transient between readings. Qualification requires 7 GiB available at start and preserves a 5 GiB floor. Smoke uses the 5 GiB floor. Power loss, low space, a clock gap, exhaustion or a held campaign take precedence over the timer.

A qualifying process must finish a campaign after six hours plus the existing one-minute margin. Only a fresh `window-complete` result with `qualified: true` counts. A crash invalidates the interval. Preserve the interrupted ID for recovery and allocate a fresh ID for the next attempt. Never sum elapsed times across processes.
