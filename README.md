# ProofShift Night Crew

**What happens when a refund succeeds, but the worker crashes before it acknowledges the message?**

ProofShift is an overnight developer workflow for finding duplicate refunds, reproducing the event sequence that caused them, and preparing a repair for human review. The project is Team Rockerzzz’s entry for [NIGHT SHIFT](https://www.wemakedevs.org/hackathons/nightshift).

## Record the demo

**[Morning report](REPORT.md) · [Recording commands and 175-second shot list](docs/RECORDING.md) · [Published six-hour log](runs/qualification/qualification-GwFlah/events.jsonl)**

On 22 December, Omega checked **493,265,664 simulated histories in 6 h 2 min** on [63d0407](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/commit/63d040775896c0d03a11699c0ae8b38454aaa537). This result predates the recording and hosted repair changes. Code generation happened in separate repair runs.

On Windows, macOS or Linux with Node 24, use a fresh clone and run

```sh
npm ci --ignore-scripts
npm run evidence
npm run dev
```

Open the printed address to see the published Moth report. In another terminal use `npm run record`. Press Ctrl+C when prompted and paste the resume command it prints. This runs Omega verification on archived Tirion edits without loading a model. For **fresh Omega decisions and Tirion edits**, follow the [Gemini recording path](docs/RECORDING.md#record-fresh-agent-work-with-gemini). A free-tier Google AI Studio project can supply the key. No recording command starts a six-hour job.

## Start here on Windows, Mac or Linux

**[Follow the operator guide or give its first paragraph to your agent](docs/TEAM_RUN.md)**. Start from a clean GitHub clone. No private source package, developer configuration or previous run directory is needed.

| Host | Full workflow | Starting point |
| --- | --- | --- |
| Windows 11 | Ubuntu 24.04 in WSL2 | [Windows setup](docs/TEAM_RUN.md#windows-11) |
| Mac Intel or Apple Silicon | Ubuntu guest in Lima | [Mac setup](docs/TEAM_RUN.md#mac-including-apple-silicon-or-other-linux-distributions) |
| Linux x86-64 or ARM64 | Native Ubuntu 24.04 or a compatible Ubuntu guest | [Linux setup](docs/TEAM_RUN.md#native-linux) |

Inside the prepared Linux environment, `bash scripts/team.sh install` sets up the pinned toolchain. Run `bash scripts/team.sh browser-deps`, `bash scripts/team.sh test` and `bash scripts/team.sh demo`. The [live setup](docs/TEAM_RUN.md#3-prepare-live-tools-and-ac) adds the model, Tirion, AC telemetry and preflight. Each stage is explicit. No setup command starts a long job.

**Evidence status.** The [qualification](runs/qualification/qualification-GwFlah/README.md) and the [earlier worker recovery](runs/milestone/README.md) have separate records. A whole-program restart needs its own footage. Hosted CI does not establish physical WSL2 or Lima results. See the [release checklist](docs/FINAL_SUBMISSION_CHECKLIST.md).

## Replay the refund regression

With Node.js 24, run the [refund tests](tests/refunds/) and print the full JSON evidence. Both commands use synthetic transactions and require no credentials.

```sh
npm run test:refunds
npm run --silent demo:refunds
```

The [fixture](tests/refunds/fixtures.mjs) pins seed `2` and one permitted fault. A 300-cent refund commits at event 4. Its acknowledgement disappears at 5, the worker restarts at 6, and a new delivery ID arrives at 7. At event 8 the [defective key](apps/payments/seed.mjs) lets A post again. The [corrected key](apps/payments/key.mjs) recognizes A and still allows the 200-cent B at event 11.

The JSON includes the schedule, per-event observations, ledger effects, and all violations. Event indexes start at zero. The separate `distinct` control posts two 250-cent entitlements in reverse order. See the [event and settlement rules](ARCHITECTURE.md#local-refund-replay).

## Check the recovery evidence

Run the following checks offline from the repository root after installing dependencies.

| Command | What it checks |
| --- | --- |
| `npm run test:night` | Checks the refund contract, qualification and recovery, gate attribution, journal, evidence states, redaction and handover. Full execution requires Linux. [CI](.github/workflows/ci.yml) runs the full suite on Linux for every PR. |
| `node --test tests/night/contracts.mjs` | Runs the refund contracts and checks the [repair drill](runs/milestone/README.md). A worker resumed verification without repeating either Tirion edit and then completed a new batch. |
| `npm run spike:verify` | Checks the [earlier sponsor drill](docs/sponsor-spike.md), which generated a comparison helper and recovered during inspection. |

The [original local rehearsals](docs/TEAM_RUN.md#4-rehearse-separately) are optional. They require a clean checkout, a local model and network reads. Older repairs lack the full origin record and are retained as historical evidence.

### Original local repair commands

Repairs share an exclusive lock on `.proofshift/repairs/repair-XXXXXX`'s parent directory. Campaigns have their own directory lock under `runs/local`. Each base admits one writer. Avoid concurrent live workloads. Resume and stop take the explicit ID printed at start.

| Command | Effect |
| --- | --- |
| `node engine/repair.mjs start` | New repair. Prints its ID and private workspace |
| `node engine/repair.mjs drill` | New repair with a forced worker SIGKILL during verification, then automatic resume |
| `node engine/repair.mjs resume repair-XXXXXX` | Continue an interrupted repair. Refused if closed, stopped or already running |
| `node engine/repair.mjs stop repair-XXXXXX` | Operator stop. Works on a live run; the worker halts before its next dispatch, Tirion call or verification |
| `node engine/review.mjs repair-XXXXXX [PR]` | Read-only diagnostic with holds, exit 2 while unresolved. The CLI has no human or merge observer and never activates code |

### Cloud checks

Optional `SONAR_TOKEN` and `GITHUB_TOKEN` environment variables authenticate reads. Each is sent only to its own HTTPS API host, never in a URL or log.

`npm run spike:sonar` reads **remote main** and checks that the GitHub check and SonarQube analysis refer to the same SHA. The [recorded main result](runs/milestone/main.json) passed for [6e2cc82](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/156211509984) with zero new lines and ten overall security findings. On [PR #1](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/1), SonarQube [blocked three findings](runs/sponsor-spike/sonar-pr-failed.json) and [passed a follow-up revision](runs/sponsor-spike/sonar-pr-passed.json). Check each new candidate and the resulting main on their own exact revisions.

[SonarQube Cloud project](https://sonarcloud.io/project/overview?id=Ashwath-Raj_Rockerzz-Night-Shift)

## Explore the workbench

Use Node.js 24 and npm. The preview needs no credentials.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. **Run evidence** (under Handover) is the live, read-only view of runs on this machine from `runs/local` and `.proofshift/repairs`. It needs `npm run dev` or `npm run preview`. Select a run and open Moth for a cited handover or run `node engine/handover.mjs RUN_ID`. Recorded historical status does not establish a verified result. The example pages, including the optional example report, read a [separate demo fixture](src/data.ts). Its incident opens at the retry. Compare the two totals, select **Reduced witness**, then open **View repair** to see why review is held. Use **Ctrl+K** or **⌘K** to search for `OP-06` and follow recovery. **Demo data** opens the data-state previews. All review choices are local and temporary.

Run `npm run build` for type checking and a production bundle. For the browser suite, install Chromium with `npx playwright install chromium` and run `npm test`. To use an existing Chrome installation instead, set `CHROME_BIN` to the executable path. The test starts its own loopback preview.

See [product context](PRODUCT.md), [visual design](DESIGN.md), [interaction details](INTERACTION_SPEC.md), [motion](MOTION_SPEC.md) and [browser acceptance](UI_ACCEPTANCE.md).

## Why the oracle checks each entitlement

An order has a 1,000-cent payment and two legitimate refunds. Refund A is 300 cents and refund B is 200 cents. The worker posts A, loses its acknowledgement, then receives A again. A check that only compares the refund total with the original payment misses the duplicate.

| Ledger result | Total refunded | Independent verdict |
| --- | ---: | --- |
| A, A, B | 800 cents | Reject the duplicate A |
| A only | 300 cents | Reject the missing B |
| A, B | 500 cents | Accept each entitlement exactly once |

The [simulator](engine/simulator.mjs) drives the [payment worker](apps/payments/worker.mjs). The [oracle](engine/oracle.mjs) compares observed postings with captured amounts and approved entitlements. A missing B becomes a violation once all deliveries are acknowledged. An unfinished history remains inconclusive unless it already violates a safety rule.

## How the crew works

1. **Cartographer** receives a snapshot of remote main and chooses a fault to explore first. [Omega](engine/team.mjs) saves workflow checkpoints and a tool journal.
2. **Search** enumerates bounded schedules, confirms the failure on a fresh ledger and [reduces the witness](engine/witness.mjs). The **Investigator** proposes a refund identity from the observed effects.
3. **Repair** tests competing identities. [Tirion](engine/artifacts.mjs) writes the key function and a JSON regression case in isolated workspaces. The supervisor validates both outputs and saves their hashes.
4. **Independent verification** [replays the full and reduced histories](engine/verification.mjs), rejects an incorrect repair, and checks that removing the fix breaks the regression test. Cloud review is a separate step.
5. **Handover** includes the [campaign report](engine/night.mjs) and a [Moth summary](engine/moth.mjs) derived from saved records. Developers control merges and activation.

## Delivery priorities

| Priority | Component | Required demonstration |
| --- | --- | --- |
| P0 | Deterministic simulator and business oracle | Reproduce a duplicate refund |
| P0 | Omega orchestration | Show real role handoffs and persistent progress |
| P0 | Tirion integration | Generate a repair and regression test |
| P0 | Independent verifier | Reject a deliberately incorrect repair |
| P0 | SonarQube Cloud | Analyze the correct candidate revision |
| P0 | Recovery controller | Resume without repeating completed operations |
| P1 | Moth | Deliver an evidence-backed morning report |
| P1 | Evolution proposals | Suggest a change and leave it inactive |
| P2 | GraphRAG and live workbench extensions | Deferred beyond the hackathon |

## Qualification and recovery

The [published window](runs/qualification/qualification-GwFlah/) ran for six uninterrupted hours with Omega on the original local profile. Keep that evidence immutable. A restart during qualification ends the qualifying interval. Record a separate short repair to demonstrate recovery. Each run has its own checkpoint and ID. See [how to read the results](REPORT.md) and the [original protocol](docs/qualification.md).

## Design documents

- [Project state](STATE.md) and [delivery plan](PLAN.md) — historical development snapshots.
- [Technical audit](docs/deadline-audit.md) — original estimates, responsibilities, risks and acceptance criteria.
- [System architecture](ARCHITECTURE.md) — agent roles, execution flow, evidence and longer-term design.
- [Developer-controlled evolution](docs/001-developer-controlled-evolution.md) — proposed approval and release protocol.
- [Design index](docs/design-index.md) — engineering concepts and deferred experiments.

## Team

**Rockerzzz** · Ashwath Raj and Udbhav Sai Karthik Metla

Tirion authored the [sample worker and seeded key](runs/milestone/tirion-build.json), helped implement the [comparison helper](sponsors/divergence.mjs) and [gate decision](sponsors/decision.mjs), and generated the [refund repair and regression](runs/milestone/events.jsonl) during the local drill. Codex assisted with planning, architecture, documentation, the workbench, integration harness, simulator, independent oracle, tests, hosted adapter and recording workflow. Claude Code assisted Udbhav with roadmap items A01–A05, B01, B03, B04, C01, C03, C05, D01 and D02, and their tests and documentation. The project owner reports that the organizers approved Tirion eligibility.

[MIT license](LICENSE)
