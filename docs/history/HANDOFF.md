# ProofShift developer handoff

> **23 December update.** The [six-hour run](../../runs/qualification/qualification-GwFlah/README.md) completed on `63d0407`. See the [current report](../../REPORT.md) and [recording guide](../RECORDING.md). The earlier plan and holds below are historical.

**Start on the latest [GitHub main](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/tree/main).** Ashwath’s completed implementation ends at `f79f96e0cf8b6fa17c34be9c46cab6423e8a6ec5`. Commit `4099acb103a2f807ba5130429f73e30793b13d8e` added the five handoff documents. Both are ancestors of this main-based handoff.

The teammate owns development, one task at a time. Ashwath independently reviews the changes, tests and evidence and decides whether to approve and merge each PR into `main`. **Qualification is on hold.**

[First-day commands](FIRST_DAY_HANDOFF.md) · [Contribution audit](ASHWATH_CONTRIBUTION_REPORT.md) · [Branch and publication guide](BRANCH_HANDOFF.md) · [Ordered roadmap](TEAMMATE_ROADMAP.md)

## What you’re taking over

ProofShift checks whether a refund worker can process retries without paying the same entitlement twice. It searches synthetic delivery schedules, reduces a failure, asks Tirion to repair a small worker in isolation and evaluates the result independently. The point is to catch business errors that a balance check misses. In this example even the defective total stays below the original payment.

| Event | Delivery-key worker | Order and entitlement key |
| --- | ---: | ---: |
| Capture 1,000 cents, approve A for 300 and B for 200 | 0 refunded | 0 refunded |
| Commit A, lose acknowledgement and restart | 300 | 300 |
| Deliver A again with a new transport ID | 600 | 300 |
| Commit B | **800, duplicate** | **500, correct** |

All amounts are synthetic. The worker uses an in-memory ledger. It sends no payment. The [public fixture](../../tests/refunds/fixtures.mjs) uses seed 2, one fault and a duplicate A at zero-based event 8. The older [recorded agent drill](../../runs/milestone/README.md) reduced a duplicate B. The workbench’s grouped demo uses EV-06. They have different event numbering and must keep their own provenance.

## Event requirements and current standing

The [official NIGHT SHIFT challenge and FAQ](https://www.wemakedevs.org/hackathons/nightshift) require an eligible public project built during the event, Tirion as the primary coding tool, a working Omega crew, a passing SonarQube Cloud gate on main, a logged unattended stretch of at least six consecutive hours, a demonstrated interruption and resume, a video up to three minutes and feedback on both tools. Disclose other AI assistance. The submission closes **23 December 2026 at 23:59 IST**. Verify registration for all team members.

The repo is public and has real historical Tirion edits and Omega runs. The fresh baseline audit passed both type checks, the production build, 17 refund tests, 26 night tests, standalone checks, the browser suite and the sponsor archive verifier. Current end-to-end sponsorship and eligibility still need verification. Codex assistance is described in [README](../../README.md#team-and-credits) and the [contribution report](ASHWATH_CONTRIBUTION_REPORT.md). Do not infer primary-tool compliance from an invocation count.

## Install and run

Use a fresh folder, Git, Node **24**, npm and Linux with `/usr/bin/flock`. The audit used Node 24.21.0 and npm 11.19.0. The offline workflow uses no model credentials. For browser tests install Playwright Chromium or export `CHROME_BIN` pointing to an available Chrome executable.

Clone the public repository. Read these six files in order before choosing work. The [first-day guide](FIRST_DAY_HANDOFF.md) also covers existing clones.

```sh
git clone https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-.git
cd Rockerzz-Night-Shift-
git switch main
git pull --ff-only origin main
cat docs/history/HANDOFF.md
cat docs/history/ASHWATH_CONTRIBUTION_REPORT.md
cat docs/history/TEAMMATE_ROADMAP.md
cat docs/history/FIRST_DAY_HANDOFF.md
cat docs/history/STATE.md
cat docs/history/PLAN.md
npm ci
if command -v google-chrome >/dev/null; then
  export CHROME_BIN="$(command -v google-chrome)"
else
  npx playwright install chromium
fi
npm test
npm run spike:verify
npm run demo:refunds
npm run dev
```

Open the loopback address printed by Vite. Select the retry, compare original and candidate totals, switch to the reduced witness, then follow **View repair** and **Recovery**. Ctrl+K or ⌘K opens the palette. The seven routes currently display **demo data**. Moth and the local review preference have no operational authority. Stop Vite with Ctrl+C. Use `npm run build` and `npm run preview` to inspect the production bundle.

| Command | What to expect at the frozen baseline |
| --- | --- |
| `npm run check` | UI type check and selected refund JS/TS checks |
| `npm run test:refunds` | 17 event, replay and oracle tests |
| `node --test tests/refunds/oracle.test.mjs` | Three direct business-oracle tests |
| `node --test tests/night/contracts.mjs` | Six contracts including the recorded repair restart |
| `node --test tests/night/recovery.test.mjs` | Eleven cases including five SIGKILL boundaries |
| `node --test tests/night/sonar.test.mjs` | Four offline PR and drift cases |
| `npm run test:night` | All 26 night tests, including the above and campaign integrity |
| `npm run spike:verify` | Offline sponsor archive consistency |
| `npm test` | Build, refund and night tests, standalone Sonar, run-directory and divergence checks, then Playwright. Run the archive verifier separately |

## Architecture and responsibility

| Module | Role and boundary |
| --- | --- |
| `apps/payments/{worker,seed,key}.mjs`, `apps/payments/retry.test.json` | The sample service, deliberately defective key, checked-in fix and regression. The seed must keep failing |
| `engine/events.ts`, `engine/simulator.mjs` | Validate the event plan before execution. Record ledger effects at commit and requeue outstanding deliveries after restart |
| `engine/oracle.mjs`, `engine/witness.mjs`, `engine/verification.mjs` | Check entitlements independently, find and reduce failures, compare controls and candidate, revert and test competing identities |
| `engine/team.mjs`, `engine/repair.mjs` | Omega runs Cartographer’s priority choice, bounded search, Investigator’s diagnosis, deterministic challenge, Tirion repair and verification. Checkpoints and tool journal capture handoffs |
| `engine/artifacts.mjs`, `sponsors/tirion.mjs` | Create disposable file-scoped workspaces, invoke the real CLI with restricted file tools, inspect output, preserve receipts. At most two attempts per file. An unresolved intent holds |
| `engine/campaign.mjs`, `engine/frontier.mjs` | The separate Omega campaign selects, audits and reviews disjoint partitions of the checked-in fix. Receipts bind run, release, round, schedule coverage, counts and coordinates |
| `engine/night.mjs`, `engine/runs.mjs`, `engine/store.mjs` | Supervise campaigns, lock writers, keep per-run events, checkpoints, results and Markdown reports. Reconcile committed work after a process kill |
| `engine/release.mjs`, `engine/identity.mjs` | Pin clean source, dependency tree, tools, model, key, test, environment and execution profile. Recheck on resume and successful closure |
| `sponsors/sonar.mjs`, `sponsors/decision.mjs`, `sponsors/gate-url.mjs` | Read GitHub and SonarQube Cloud. Require identity, passing conditions and corresponding check. No remote writes |
| `src/main.tsx`, `src/data.ts`, `src/Incident.tsx`, `src/Execution.tsx`, `src/Views.tsx` | Fixture-backed React workbench. The next integration needs a safe read-only evidence projection |

The [architecture](../design/ARCHITECTURE.md) separates working slices from longer-term designs. [ADR 001](../design/001-developer-controlled-evolution.md) is a proposal. No production release service, inventory system or GraphRAG infrastructure is required for the event.

## Live Tirion and Omega setup

Use the [sponsor setup](../sponsor-spike.md#reproduce-the-spike) and [Tirion installation guide](https://www.tirioncode.com/reference/getting-started/install/). Historical Linux trials used x86-64, Ollama 0.40.2 on `127.0.0.1:11434`, Gemma 4 `gemma4:e2b-it-q4_K_M`, Tirion 0.5.0.983 and the locked Future AGI Omega 1.8.1 packages. The original sponsor spike also requires Bubblewrap at `/usr/bin/bwrap`. Install verified tools on your own host. Have Ollama running and the model available before dispatch.

The committed [.env.example](../../.env.example) documents the binary and spike model. Node scripts read process variables. Set them in the shell. The campaign release builder at this revision requires a real executable at `.proofshift/bin/tirion` even if the adapter accepts `TIRION_BIN`. For a fresh checkout with Tirion already on PATH, prepare a private copy once.

```sh
command -v tirion
mkdir -p -m 700 .proofshift/bin
test -e .proofshift/bin/tirion || install -m 700 "$(command -v tirion)" .proofshift/bin/tirion
export TIRION_BIN="$PWD/.proofshift/bin/tirion"
"$TIRION_BIN" --version
ollama list
```

If missing, provision the pinned model through Ollama using `ollama pull gemma4:e2b-it-q4_K_M`. `SPIKE_MODEL` affects the original spike only. `npm run spike:crew` enables `SPIKE_TIRION=1` and runs the separate comparison-helper drill. Use the refund workflow below for the real project scenario. Check local resource headroom and service availability first.

| Live command | Scope and evidence |
| --- | --- |
| `node engine/repair.mjs start` | New repair under `.proofshift/repairs/repair-*`, holding the run lock. Reads remote main as a baseline signal. Tirion writes candidate files in isolation |
| `node engine/repair.mjs drill` | Fresh repair with an intentional worker SIGKILL during verification and automatic resume. Expect two accepted edits, no repeated calls after restart, verification and a new boundary batch |
| `node engine/repair.mjs resume repair-XXXXXX` | Explicit ID required. Refused while another supervisor holds the lock, after `stop` or once `result.json` closes the run. Ambiguous edits stay on hold |
| `node engine/repair.mjs stop repair-XXXXXX` | Persists `stop.json` outside agent control. The worker halts before its next dispatch, Tirion call or verification |
| `node engine/night.mjs smoke` | Two width-one campaign rounds under a fresh `runs/local/smoke-*`. Main is the reference. No candidate endorsement or duration credit |

A02 added explicit-ID resume and a persisted operator stop for repairs. Campaign runs still have no stop command: if necessary terminate the supervised process group, preserve its directory and confirm all workers have exited. Stopping a qualification forfeits continuity.

## Check the exact cloud revision

The [project](https://sonarcloud.io/project/overview?id=Ashwath-Raj_Rockerzz-Night-Shift) is `Ashwath-Raj_Rockerzz-Night-Shift`. The committed reader makes public, timed requests without following redirects. A separate historical account check succeeded. Centralized authenticated configuration remains work item B01. Do not copy someone else’s credentials. Never put tokens in URLs, client variables, Git, agent prompts or reports.

Run `git fetch origin` followed by `npm run spike:sonar -- "$(git rev-parse origin/main)"` for current remote main only. The audit encountered an exhausted public GitHub quota. An unavailable, stale or failed check means hold.

For a **published, open PR into main** with the actual PR head checked out cleanly, use the following read-only probe from the project root. Enter the real refund PR number when prompted. This uses the same baseline comparison as the runner. It does not launch a campaign or bind generated Tirion bytes to this commit.

```sh
git fetch origin
read -r -p 'Open refund PR number > ' PR_NUMBER
PR_NUMBER="$PR_NUMBER" node --input-type=module <<'NODE'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { gates } from './engine/night.mjs'
import { repository } from './sponsors/sonar.mjs'
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
assert.equal(git('status', '--porcelain', '--untracked-files=all'), '')
assert.equal(git('remote', 'get-url', 'origin'), 'https://github.com/' + repository + '.git')
const base = git('rev-parse', 'origin/main')
const commit = git('rev-parse', 'HEAD')
const number = Number(process.env.PR_NUMBER)
assert.ok(Number.isSafeInteger(number) && number > 0)
const result = await gates({source:{repository,commit}, expectedMain:base, target:{kind:'pr',number,base}})
console.log(JSON.stringify(result, null, 2))
NODE
```

The verifier compares GitHub base, head, repository, check app, PR link and time interval with the Sonar PR row and v2 analysis status. It re-reads identities and compares PR-scoped and analysis-specific gates. Main needs a distinct analysis at the current base. A passing check on spike PR #1 or old main does not qualify your candidate. After an approved merge, verify the actual new main separately.

## Inspect the evidence

- [Sponsor spike](../../runs/sponsor-spike) contains the earlier helper, rejected draft, checkpoints, journal and historical cloud receipts. [Repair drill](../../runs/milestone) contains the seed-era witness, two accepted hashes and the interrupted verifier. Compare `before-kill.json`, `checkpoint.json`, `events.jsonl` and `verified.json`. The final journal entry alone can show a started read.
- [Qualification records](../../runs/qualification/README.md) and the [launch hold](../../runs/launch/50c9442.md) cover earlier smoke, recovery, authentication and machine observations. The contribution report summarizes later host contention from a separate local evidence branch. Read [the audit](ASHWATH_CONTRIBUTION_REPORT.md) for exact bounds. No historical run supplies six-hour credit.
- For a fresh campaign inspect `runs/local/<id>/release.json`, `start.json`, `preflight.json`, `events.jsonl`, `progress.json` and `campaign-*/` partition receipts, checkpoints, journals and events. Compare unique coordinates to the frontier. `closing.json` is intent. Read `result.json` for closure, `report.md` or `recovery.md` for the summary and `final-gates.json` for a qualifying verdict. Keep unreviewed files private.

## Qualification and recovery

**Hold until E01 and E02 pass.** Read [the protocol](../qualification.md). Require clean source, exact origin and candidate, available APIs, pinned tools and model, AC telemetry at `/sys/class/power_supply/ACAD/online`, verified sleep prevention, a quiet stable host and the plan’s 8 GiB free-space target. The qualification runner enforces 7 GiB at admission, 5 GiB thereafter and a 30-second sampling limit. Verify memory and paging separately. A prior cold run exhausted swap and the quiet repeat remains outstanding.

For the future authorized window, use `node engine/night.mjs qualify main` on the clean, analyzed main checkout after final review and merge. The runner also supports a separate open-PR mode described in the protocol. Time and results belong only to the exact revision tested. Do not intervene during the measured window. Wait for a completed round after **21,660,000 ms**. Require the actual timestamps, active work throughout, a consistent release, passing final checks, a reconciled frontier, `window-complete`, `qualified: true` and `resumed: false`. Preserve failures.

Use a different run ID and separate workspace for the recovery demonstration. The campaign command is `node engine/night.mjs resume "$RUN_ID"` with the printed interrupted ID. It reconciles the committed prefix and normally completes at most one campaign. Recovery cannot extend an earlier interval. A fresh qualification requires a fresh ID. Per-file atomic replacement protects against tested process interruptions only. Retain original files and produce read-only checksums before publishing redacted copies.

## WHAT NOT TO BREAK

1. Independent checks derive correctness from approved entitlements and observed postings. Agent output, total balance and exit code are insufficient.
2. A retry with a different delivery ID must be harmless. Preserve separate legitimate equal-value refunds and repeated local IDs across orders. Keep the defect reproducible.
3. Keep the release pin, including source, tree, model, dependencies, tools, campaign and environment. A documentation commit also changes the revision.
4. Bind every cloud verdict to the exact analyzed SHA, project, PR and check. Keep the main baseline, candidate and post-merge main distinct.
5. Validate completed effects on resume. Reuse each valid receipt once, reject contradictions, hold ambiguous edits and perform new work. Never credit a resumed window as uninterrupted.
6. Keep model observations as data. Restrict tools and isolate candidate writes. Never grant an agent merge, release activation, secret access or control over trust roots. A human merge and activation remain separate.
7. Retain genuine Omega orchestration, real Tirion changes and real cloud checks. Mark fixtures and archived results. Never present them as a fresh live success.

## Next owner and finish line

Start with [A01](TEAMMATE_ROADMAP.md#a-feature-completion). The current repair supervisor trusts some cached output, uses a shared latest pointer and has incomplete patch validation. A separate unfinished draft fails a real Omega checkpoint probe. The [audit](ASHWATH_CONTRIBUTION_REPORT.md#preserved-working-files) records the findings. You need only the files in this checkout. Follow with repair isolation, exact patch and gate binding, credential-safe adapters, closure verification, run-backed UI and the tests in [the roadmap](TEAMMATE_ROADMAP.md).

Use the [branch and review procedure](BRANCH_HANDOFF.md). For each task, update `main` with `git pull --ff-only origin main`, create a focused branch, implement and test, then open a PR into `main`. Wait for Ashwath’s independent review and merge before starting the next task. Work through any requested changes on the same PR. The last candidate’s PR verdict and the resulting main verdict each need their own exact SHA.

### Definition of done for submission

- [ ] Verify team registration, project eligibility, documented primary Tirion use and disclosure of other AI tooling.
- [ ] Public repository contains reviewed code, current README, install and run commands, safe `.env.example` and a passing full suite on the chosen release.
- [ ] Demonstrate Omega and real Tirion edits on a clean candidate. Verify that candidate’s PR and the independently analyzed resulting main. Provide the SonarQube Cloud project link.
- [ ] Publish reviewed timestamped evidence under `runs/` for one genuinely uninterrupted six-hour run and separate pull-the-plug proof with resumed and new work.
- [ ] Provide a working video of at most 180 seconds showing Tirion, Omega, the replay, interruption and evidence. Complete feedback for both sponsors.
- [ ] Verify links anonymously and retain the organizer’s submission confirmation. No release activation is required.
