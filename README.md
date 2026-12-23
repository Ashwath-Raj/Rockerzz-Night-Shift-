# ProofShift

> Find duplicate refunds overnight and give your payments team a verified repair to review.
 Team Rockerzzz built ProofShift for [NIGHT SHIFT](https://www.wemakedevs.org/hackathons/nightshift).

[![Night Shift](https://img.shields.io/badge/Night%20Shift-2026-315f50)](https://www.wemakedevs.org/hackathons/nightshift)
[![CI](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/actions/workflows/ci.yml)
[![Node.js](https://img.shields.io/badge/Node.js-24.21-417e38)](#quickstart)
[![MIT license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[Watch the replay](#refund-replay) · [Quickstart](#quickstart) · [Morning report](REPORT.md) · [SonarQube gate](https://sonarcloud.io/dashboard?id=Ashwath-Raj_Rockerzz-Night-Shift&branch=main) · [Submission portal](https://www.wemakedevs.org/hackathons/nightshift/submit)

**493,265,664** simulated refund histories checked by Omega across **448 campaigns** in **6 h 2 min 5 s**. [Published run and source revision](runs/qualification/qualification-GwFlah/README.md)

## Refund replay

![Four-step replay showing approved refunds, acknowledgement loss, duplicate delivery, and the corrected ledger](docs/assets/refund-replay.gif)

- The simulator retries refund A after a lost acknowledgement. The delivery ID changes and the defective worker pays A twice.
- The repaired key matches the same order and entitlement across deliveries. Both legitimate refunds post once, bringing the total to **$5.00**.

This loop illustrates the deterministic output of `npm run demo:refunds`. [Workbench screenshot](docs/assets/moth-report.png) · [Live demo and recording guide](docs/RECORDING.md)

## The bug

A worker commits a 300-cent refund and loses the acknowledgement. When delivery retries under a new ID, the worker pays the same refund again. Add a legitimate 200-cent refund and the ledger shows **800 cents** against **500 cents** authorized. An aggregate limit of 1,000 cents would allow both totals. ProofShift checks each authorized refund, so it can reject the duplicate and confirm that the legitimate second refund still posts. All transactions are simulated.

## Results

| Run | What it demonstrated | Evidence |
| --- | --- | --- |
| Six-hour qualification · 22 December | Omega checked **493,265,664 simulated histories** in **448 campaigns** over **6 h 2 min 5 s**. The run verified the existing repair on `63d0407`. | [Summary](runs/qualification/qualification-GwFlah/README.md) · [Events](runs/qualification/qualification-GwFlah/events.jsonl) · [Terminal log](runs/qualification/qualification-GwFlah/terminal.log) |
| Live Gemini repair · 23 December | Tirion generated the repair and regression on the first try. After Ctrl+C, Omega restored the checkpoint and retained both edits. The new process passed **3,354 schedules** and **107,328 additional histories**. | [Rehearsal summary and handoff](REPORT.md#separate-evidence-for-code-generation-and-recovery) |
| SonarQube findings fixed · 20 and 23 December | SonarQube failed [PR #1](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/1) with three security issues. Tirion wrote the URL helper used in the fix, and the gate passed. It later flagged a hardcoded address on main. Tirion fixed it in [PR #37](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/37), and SonarQube passed the change before it was merged. | [Failed check](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/156287737842) · [Passed check](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/156288483483) · [PR #37](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/37) |
| Repository checks | CI runs the full suite on Linux x64 and ARM64, plus compatibility suites on Windows and macOS. SonarQube evaluates main and each reviewed candidate against their own revisions. | [GitHub Actions](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/actions) · [SonarQube Cloud](https://sonarcloud.io/dashboard?id=Ashwath-Raj_Rockerzz-Night-Shift&branch=main) |

## Quickstart

Use Git and Node.js **24.21.0**. The workbench and deterministic replay run on Windows, macOS and Linux.

```sh
git clone --branch main --single-branch https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-.git ProofShift
cd ProofShift
npm ci --ignore-scripts
npm run evidence
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). The **Moth report** opens on the published run. Move the campaign slider and follow a link to its exact log line. The **Incidents** view shows the sample trace. Look for the second posting after redelivery and compare the original ledger with the repaired one.

In another terminal in the same checkout, run `npm run demo:refunds` for the terminal replay or `npm run record` to rehearse checkpoint recovery with the archived Tirion edits. At the checkpoint, press **Ctrl+C** and run the resume command it prints.

## Platform handoff

The [submission walkthrough](docs/SUBMISSION_READINESS.md) connects one bounded Omega campaign, worker receipts, Moth search, signed local review and rollback. The [team handoff](docs/PLATFORM_HANDOFF.md) covers setup for teammates. Use the local Moth evidence search to find refunds, repairs and campaign outcomes across indexed runs. Results carry the original revision and source citation. Start with the published qualification, then import a verified local run when your team has one. [Set up evidence search](docs/DEPLOYMENT_GUIDE.md) · [Implementation status](docs/FEATURE_IMPLEMENTATION_TRACEABILITY.md)

## Run a fresh repair

Use Ubuntu 24.04 on **Linux**, **Windows via WSL2**, or **macOS via Lima**. The hosted route uses Gemini 3.1 Flash-Lite and Tirion. Complete the platform and installer steps, then put your Gemini key in the checkout's Git-ignored **`.env.local`**. The public template is [`.env.example`](.env.example), and the [configuration reference](docs/CONFIGURATION.md) lists every setting.

```sh
npm run cloud -- check
npm run cloud -- record
```

1. Watch Omega choose a fault and propose a refund identity. Tirion writes the repair and regression case.
2. At **next step verify**, press **Ctrl+C**. Run the printed `npm run cloud -- resume …` command with your run ID.
3. Match the checkpoint fingerprints and check the verification counts. Open **Local run evidence** and select your repair for its Moth handover.

The verifier checks the candidate locally. A private patch awaits its own SonarQube result and human review. Use the [175-second shot list](docs/RECORDING.md#shot-list) to film the full sequence.

## How it works

```mermaid
flowchart LR
    A["Seeded refund histories"] --> B["Omega agents choose and investigate"]
    B --> C["Simulator and independent ledger oracle"]
    C --> D["Tirion generates patch and regression"]
    D --> E["Verifier replays the patch"]
    B --> F["Local checkpoints and tool journal"]
    E --> F
    F --> G["Read-only evidence API and Moth workbench"]
    E --> H["Human review and commit-specific SonarQube gate"]
    I["Gemini for the hosted repair"] --> B
    I --> D
```

| Stage | Responsibility |
| --- | --- |
| Reproduce | Omega's [Cartographer and Investigator](engine/team.mjs) guide a bounded search. The [simulator and oracle](engine/oracle.mjs) replay the ledger and verify each entitlement. |
| Repair | [Tirion](sponsors/tirion.mjs) edits the refund key function and its regression case in an isolated workspace. The supervisor validates and hashes both files. |
| Verify and recover | The [independent verifier](engine/verification.mjs) checks the fix, rejects a deliberately incorrect key, and verifies that reverting the patch brings the bug back. Omega resumes remaining work from a saved checkpoint. |
| Handover | [Moth](engine/moth.mjs) projects persisted evidence into a report. [SonarQube Cloud](sponsors/sonar.mjs) provides revision-bound quality evidence, and a human controls review and merge. |

## Repository map

| Location | Contents |
| --- | --- |
| [`apps/payments/`](apps/payments/) | Simulated payment worker, original defect, repair and regression case |
| [`engine/`](engine/) | Search, oracle, checkpoints, qualification, verification and handover |
| [`sponsors/`](sponsors/) | Tirion, model and SonarQube integrations and tool experiments |
| [`src/`](src/) | React workbench with evidence, incident replay and recovery views |
| [`scripts/`](scripts/) and [`tests/`](tests/) | Operator commands, platform setup and regression tests |
| [`docs/`](docs/README.md) | Runbooks, configuration, architecture, design and development history |
| [`runs/`](runs/) | Reviewed evidence. Local campaign data and private repair workspaces are ignored by Git. |

## Develop and verify

Run `npm run test:refunds` for the payment contracts. On Linux, install Chromium with `npx playwright install --with-deps chromium` and run `npm test` for the full suite. Use [the operator guide](docs/TEAM_RUN.md) for platform setup, [the architecture](docs/design/ARCHITECTURE.md) for runtime details and [the submission checklist](docs/FINAL_SUBMISSION_CHECKLIST.md) for the evidence package.

## Engineering limits

The simulator uses bounded histories and synthetic transactions. It does not connect to a payment network. Hosted repair depends on Gemini access and quota, while the deterministic replay and workbench work without a key. Checkpoints preserve completed work. An interrupted qualification requires a new uninterrupted window.

## Team and credits

- **Ashwath Raj** ([@Ashwath-Raj](https://github.com/Ashwath-Raj)) · Project architecture, simulator and verifier, workbench, hosted repair and release tooling.
- **Udbhav Sai Karthik Metla** ([@udbhav-metla](https://github.com/udbhav-metla)) · Checkpoints and repair controls, evidence and quality gates, WSL telemetry, and the six-hour qualification run.

Tirion authored the [sample worker and seeded key](runs/milestone/tirion-build.json), helped implement the comparison helper and gate decision, and generated the refund repair and regression in the [recorded drill](runs/milestone/README.md), and fixed a [SonarQube finding](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/37) in the loopback check. Codex assisted with planning, architecture, documentation, the workbench, the simulator and oracle, integration, tests and recording. Claude Code assisted with the roadmap implementation and its tests and documentation. The project owner reports that organizers approved Tirion eligibility.

[MIT license](LICENSE)
