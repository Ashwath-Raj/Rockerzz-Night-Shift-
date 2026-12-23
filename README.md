<div align="center">

<img src="docs/media/story.webp" alt="ProofShift's story: a $3 refund is paid twice, the overpayment grows with every retry, then night falls and the ProofShift moth takes over" width="100%">

# ProofShift

### Find double refunds overnight. Wake up to a tested fix.

**A night shift for your payments code.** Two Omega agents hunt for refunds that get paid twice, Tirion writes the fix and its test, and SonarQube checks the code before a person approves the merge.

<br>

[**Watch the demo**](https://youtu.be/q-sj-55xFHQ) &nbsp;&nbsp;|&nbsp;&nbsp; [**Run it in 5 commands**](#quickstart) &nbsp;&nbsp;|&nbsp;&nbsp; [**Read the morning report**](REPORT.md) &nbsp;&nbsp;|&nbsp;&nbsp; [**See the six-hour log**](runs/qualification/qualification-GwFlah/README.md)

[![CI](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/actions/workflows/ci.yml)
[![Quality gate](https://sonarcloud.io/api/project_badges/measure?project=Ashwath-Raj_Rockerzz-Night-Shift&metric=alert_status)](https://sonarcloud.io/dashboard?id=Ashwath-Raj_Rockerzz-Night-Shift&branch=main)
[![Node.js 24.21](https://img.shields.io/badge/Node.js-24.21-187560)](#quickstart)
[![MIT license](https://img.shields.io/badge/license-MIT-c25526)](LICENSE)

<sub>Built by team Rockerzzz for [NIGHT SHIFT](https://www.wemakedevs.org/hackathons/nightshift). Every payment in this project is simulated.</sub>

</div>

<br>

> A shop refunds you $3. The payment goes through, but the confirmation gets lost.\
> So the system tries again, and you get paid twice.\
> Once is funny. Thousands of times is real money.

ProofShift hunts for that bug while your team sleeps. It replays refunds with lost confirmations, retries and mixed-up orders, and checks every payment against what was approved. When a refund is paid twice, it saves the exact steps, gets a fix written and tested, and leaves a report for the morning.

<br>

## The bug, in one story

Two refunds are approved for one order: **$3.00** and **$2.00**.

- The $3.00 refund is paid, but its confirmation never arrives.
- The system retries with a **new delivery ID**, so the old code thinks it's a new refund and pays again.
- The customer gets **$8.00** instead of **$5.00**.
- The original payment was $10.00, so a simple "never refund more than was paid" check **misses it**.

```mermaid
%%{init: {'themeVariables': {'xyChart': {'plotColorPalette': '#187560, #c25526'}}}}%%
xychart-beta
    title "Dollars refunded for the same order"
    x-axis ["Approved", "Paid with the bug", "Paid after the fix"]
    y-axis "Dollars" 0 --> 10
    bar [5, 0, 5]
    bar [0, 8, 0]
```

The fix is one idea: **same order + same approval = same refund**, however many times it's retried.

```diff
 export function refundKey(event) {
-  return event.deliveryId;
+  return JSON.stringify([event.orderId, event.entitlementId]);
 }
```

<br>

## Who is this for?

<table>
<tr>
<td width="33%" valign="top">

### 🛠️ The payments engineer
*owns the refund code*

- Gets the exact steps that cause a double refund
- Gets a small fix and a test that fails without it
- Reviews real code, not a vague warning

</td>
<td width="33%" valign="top">

### 🌅 The morning reviewer
*decides what gets merged*

- Opens one report with what broke and what was checked
- Follows each claim to its log line or file
- Always has the final say. Nothing merges by itself

</td>
<td width="33%" valign="top">

### 💸 The finance team
*finds the missing money*

- Sees approved and paid amounts side by side
- Learns how a double refund slips past a total limit
- Can check that the second, *real* refund still goes through

</td>
</tr>
</table>

It fits any team whose refunds, payouts or credits can be **retried after a timeout**. Today it's a working prototype on simulated payments, so try it on the included refund worker first.

<br>

<a id="refund-replay"></a>

## See it

<div align="center">

[![Watch the ProofShift demo on YouTube](https://img.youtube.com/vi/q-sj-55xFHQ/maxresdefault.jpg)](https://youtu.be/q-sj-55xFHQ)

**▶ Watch the whole story in 2 minutes 11 seconds**

</div>

<table>
<tr>
<td width="50%"><img src="docs/media/fix.webp" alt="Tirion replaces the delivery ID with the order and approval, then writes a test that loses the confirmation and expects one payment"></td>
<td width="50%"><img src="docs/media/plug.webp" alt="A real recorded run is stopped with Control C, then resumes from the same checkpoint and finishes checking"></td>
</tr>
<tr>
<td align="center"><b>Tirion writes the fix.</b> Then a test, so the bug can't come back unnoticed.</td>
<td align="center"><b>Pull the plug.</b> The whole run stops, then carries on from the same checkpoint.</td>
</tr>
<tr>
<td><img src="docs/media/night.webp" alt="A counter climbs to 493,265,664 simulated refund histories while 448 campaigns fill a six-hour timeline"></td>
<td><img src="docs/media/sonar.webp" alt="SonarQube reports three security issues, then zero after the fix, then one more that Tirion fixes, then zero open issues"></td>
</tr>
<tr>
<td align="center"><b>Six hours alone.</b> Every bar is one campaign, at its real time in the log.</td>
<td align="center"><b>SonarQube said no.</b> Then we fixed it, and it said yes.</td>
</tr>
</table>

<div align="center">

<img src="docs/assets/moth-report.png" alt="The Moth morning report in the ProofShift workbench" width="80%">

<sub>The Moth report: what a reviewer opens in the morning. Every number leads to its evidence.</sub>

</div>

<br>

## How it works

```mermaid
flowchart TB
    subgraph FIND["🌙 Find the bug"]
        direction LR
        G{{"SonarQube<br/>is main healthy?"}} -->|"yes"| C["🧭 Cartographer<br/>picks what to test"]
        G -->|"no"| X["Stop. No agent<br/>starts"]
        C --> R["Replay refunds until<br/>one is paid twice"]
        R --> I["🔎 Investigator<br/>works out why"]
    end
    subgraph FIX["🛠️ Fix it and prove it"]
        direction LR
        T["Tirion writes<br/>the fix and its test"] --> K[("Omega saves<br/>a checkpoint")]
        K --> V["Independent check<br/>thousands of retry orders"]
    end
    subgraph DAY["🌅 Hand it over"]
        direction LR
        M["🦋 Moth writes the<br/>morning report"] --> S{{"SonarQube<br/>checks the new code"}}
        S --> P(["🙋 A person<br/>approves"])
    end
    FIND --> FIX --> DAY

    classDef omega fill:#c25526,stroke:#a44018,color:#ffffff;
    classDef proof fill:#187560,stroke:#0f4f41,color:#ffffff;
    classDef stop fill:#b13c33,stroke:#7d2a24,color:#ffffff;
    class C,I,K omega;
    class T,V,M,P proof;
    class X stop;
    style FIND fill:transparent,stroke:#c25526
    style FIX fill:transparent,stroke:#187560
    style DAY fill:transparent,stroke:#187560
```

| Tool | Its job here | Where |
|---|---|---|
| **Omega** | Runs the two agents, the work queue and the checkpoints, so a stopped run can continue | [`engine/team.mjs`](engine/team.mjs), [`engine/repair.mjs`](engine/repair.mjs) |
| **Tirion** | Writes the fix and its test in a separate workspace, limited to those two files | [`sponsors/tirion.mjs`](sponsors/tirion.mjs) |
| **SonarQube Cloud** | Stops the run if main is unhealthy, and checks each change before it's merged | [`sponsors/sonar.mjs`](sponsors/sonar.mjs) |

### What happens when you pull the plug

```mermaid
sequenceDiagram
    actor P as 🙋 You
    participant O as Omega
    participant T as Tirion
    participant V as Verifier

    O->>T: write the fix and the test
    T-->>O: two files, checked and fingerprinted
    O->>O: save checkpoint, next step is verify
    P-xO: Ctrl+C, everything stops
    Note over O,V: Nothing is running
    P->>O: resume the same run
    O->>O: load the same checkpoint
    Note over O,T: No agent call or edit is repeated
    O->>V: carry on with verify
    V-->>P: 3,354 retry orders and 107,328 more histories pass
```

### Can this fix be merged?

```mermaid
flowchart TD
    A["A fix is ready"] --> B["Does every approved refund post exactly once?"]
    B -->|"no"| NO["❌ Rejected"]
    B -->|"yes"| C["Does the bug come back when the fix is removed?"]
    C -->|"no"| NO
    C -->|"yes"| D["Does a deliberately wrong fix get caught?"]
    D -->|"no"| NO
    D -->|"yes"| E["Did SonarQube pass this exact version?"]
    E -->|"no"| NO
    E -->|"yes"| F["Did a person approve it?"]
    F -->|"no"| NO
    F -->|"yes"| OK["✅ Merge"]

    classDef yes fill:#187560,stroke:#0f4f41,color:#ffffff;
    classDef no fill:#b13c33,stroke:#7d2a24,color:#ffffff;
    class OK yes;
    class NO no;
```

The first three checks run inside ProofShift. SonarQube and the final approval happen on the pull request.

<br>

## Proof it works

We left Omega alone for **6 hours, 2 minutes and 5 seconds** on 22 December 2026. It finished **448 campaigns** and checked **493,265,664 simulated refund histories** against our existing fix. Nobody touched it.

```mermaid
%%{init: {'themeVariables': {'xyChart': {'plotColorPalette': '#2a9d7c'}}}}%%
xychart-beta
    title "Refund histories checked, in millions"
    x-axis "Hours since the start" [0, 1, 2, 3, 4, 5, 6]
    y-axis "Millions" 0 --> 500
    line [0, 81.1, 161.6, 244.0, 326.4, 408.8, 493.3]
```

```mermaid
%%{init: {'themeVariables': {'pie1': '#187560', 'pie2': '#c25526', 'pie3': '#d9a441', 'pieSectionTextColor': '#ffffff', 'pieOpacity': '1'}}}%%
pie showData
    title Millions of histories, by what was being tested
    "Partial refunds" : 301.4
    "Same approval ID on two orders" : 96.6
    "IDs that look alike when joined" : 95.3
```

| What we ran | What happened | See for yourself |
|---|---|---|
| **The six-hour run**, 22 December | 448 campaigns, 0 restarts, on version `63d0407` | [Summary](runs/qualification/qualification-GwFlah/README.md), [event log](runs/qualification/qualification-GwFlah/events.jsonl), [terminal log](runs/qualification/qualification-GwFlah/terminal.log) |
| **A live fix with a full stop**, 23 December | Tirion got both files right on the first try. Omega resumed without repeating them | [Morning report](REPORT.md#separate-evidence-for-code-generation-and-recovery) |
| **SonarQube against us**, 20 and 23 December | It failed our first pull request, and later flagged one more issue. Tirion helped fix both | [Failed](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/156287737842), [passed](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/156288483483), [PR #37](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/37) |
| **Tests on every change** | Full suite on Linux x64 and ARM64, smaller suites on Windows and macOS | [GitHub Actions](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/actions) |

```mermaid
%%{init: {'themeVariables': {'xyChart': {'plotColorPalette': '#b13c33'}}}}%%
xychart-beta
    title "Issues SonarQube reported, and what was left after each fix"
    x-axis ["PR 1 opened", "PR 1 fixed", "Found on main", "PR 37 merged"]
    y-axis "Issues" 0 --> 4
    bar [3, 0, 1, 0]
```

The six-hour run **checked an existing fix**. It didn't write new code. The live fix was a separate, shorter run.

<br>

<a id="quickstart"></a>

## Run it

You need Git and [Node.js](https://nodejs.org) **24.21.0**. This part works on Windows, macOS and Linux, with no API key.

```sh
git clone --branch main --single-branch https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-.git ProofShift
cd ProofShift
npm ci --ignore-scripts
npm run evidence
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Then open [http://127.0.0.1:5173](http://127.0.0.1:5173).

| Try this | What you'll see |
|---|---|
| **Moth report** | The six-hour run. Move the slider and jump to the exact log line |
| **Incidents** | The double refund, one step at a time, before and after the fix |
| `npm run demo:refunds` | The same bug and fix in your terminal |
| `npm run record` | The stop-and-resume test, using saved Tirion edits. Press **Ctrl+C** at the checkpoint, then run the command it prints |

<a id="run-a-fresh-drill"></a>

### Watch it write a new fix

This part needs Linux, Windows with WSL2, or macOS with Lima, plus a free Gemini key. Follow the [setup guide](docs/TEAM_RUN.md), then put your key in `.env.local`. Git ignores that file, so your key stays private. [`.env.example`](.env.example) and the [settings list](docs/CONFIGURATION.md) explain every option.

```sh
npm run cloud -- check
npm run cloud -- record
```

When you see **next step verify**, press **Ctrl+C** and run the resume command it prints. A new fix stays on your computer until SonarQube and a person have checked it.

<br>

## What's in the repo

```
ProofShift/
├── apps/payments/          the refund worker
│   ├── seed.mjs            the original bug
│   ├── key.mjs             the fix
│   └── retry.test.json     the test that catches it
├── engine/                 the night shift
│   ├── team.mjs            Omega agents and checkpoint checks
│   ├── repair.mjs          find, fix, stop, resume
│   ├── night.mjs           the six-hour run
│   ├── simulator.mjs       lost confirmations, retries, mixed-up orders
│   ├── oracle.mjs          compares every payment with its approval
│   ├── verification.mjs    tries to prove the fix wrong
│   └── moth.mjs            builds the morning report
├── sponsors/               Tirion, SonarQube and Gemini connections
├── src/                    the workbench website (React)
├── tests/                  refund, night shift and browser tests
├── runs/                   published evidence
│   ├── milestone/          the first Tirion fix and recovery test
│   └── qualification/      the six-hour run and its logs
├── scripts/                setup, recording and evidence tools
├── docs/                   guides, architecture and history
└── REPORT.md               the morning report
```

To run the tests:

```sh
npm run test:refunds                              # refund tests, any system
npx playwright install --with-deps chromium       # once, on Linux
npm test                                          # everything, on Linux
```

**Go deeper:** [architecture](docs/design/ARCHITECTURE.md), [all guides](docs/README.md), [searching past evidence](docs/DEPLOYMENT_GUIDE.md), [what's built and what isn't](docs/FEATURE_IMPLEMENTATION_TRACEABILITY.md).

<br>

## The look

Porcelain by day, graphite by night. **Clay** marks the original code and what the bug paid. **Pine** marks the fix and what was approved. **Red** only appears when something is wrong. The moth is the shift lead who hands over in the morning. Type is Geist, and the full rules are in the [design guide](docs/design/DESIGN.md).

<br>

## Limits

- Payments are simulated. ProofShift doesn't move real money or connect to a live payment system.
- It looks for one family of bugs: refunds paid twice after a retry. The histories it checks are bounded.
- A new fix depends on Gemini being available. We saw it time out. The replay and the workbench don't need it.
- A small local model struggled: 9 of 12 attempts on a laptop ran out of time. The hosted model worked much better.
- No Omega agent starts a SonarQube fix by itself yet. A person started the Tirion fix in PR #37.

<br>

## Team and credits

| | |
|---|---|
| **Ashwath Raj** ([@Ashwath-Raj](https://github.com/Ashwath-Raj)) | Architecture, simulator and verifier, workbench, hosted repair and release tools |
| **Udbhav Sai Karthik Metla** ([@udbhav-metla](https://github.com/udbhav-metla)) | Checkpoints and repair controls, evidence and quality gates, WSL telemetry, the six-hour run |

**How AI helped.** Tirion wrote the [refund worker and its original bug](runs/milestone/tirion-build.json), the [refund fix and its test](runs/milestone/README.md), and the [SonarQube fix in PR #37](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/37), and helped with the comparison helper and gate decision. Codex helped with planning, architecture, documentation, the workbench, the simulator, integration, tests and recording. Claude Code helped with the roadmap work, tests, documentation and media. The project owner reports that organizers approved Tirion eligibility.

<br>

## License

ProofShift is open source under the [MIT license](LICENSE), © 2026 Ashwath Raj. You can use, change and share it, including commercially, as long as you keep the copyright and license notice. It comes with no warranty.

| Built with | License |
|---|---|
| Omega packages, Neo4j driver, Playwright, TypeScript | Apache 2.0 |
| React, Vite, Stripe library | MIT |
| Lucide icons | ISC |
| Geist font | OFL 1.1 |
| axe-core (tests only) | MPL 2.0 |

<br>

<div align="center">

[**Watch the demo**](https://youtu.be/q-sj-55xFHQ) &nbsp;|&nbsp; [**Run it**](#quickstart) &nbsp;|&nbsp; [**Read the morning report**](REPORT.md)

Made on the night shift, by a moth and team Rockerzzz.

</div>
