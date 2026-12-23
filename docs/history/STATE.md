# ProofShift project state

> **23 December update.** The [six-hour run](../../runs/qualification/qualification-GwFlah/README.md) completed on `63d0407`. See the [current report](../../REPORT.md) and [recording guide](../RECORDING.md). The earlier plan and holds below are historical.

**21 December 2026 · Development handoff on main**

The [completed implementation](ASHWATH_CONTRIBUTION_REPORT.md) through `f79f96e` and the five handoff documents from `4099acb` are in this history. The baseline audit passed the build, 17 refund tests, 26 night tests, standalone and browser checks and archive verification. Start from [HANDOFF.md](HANDOFF.md). The teammate takes the first unfinished task, A01, from current main. Ashwath reviews each PR into main and approves and merges accepted changes before the next task starts.

**Qualification remains on hold.** A clean checkout and passing local tests do not establish a cloud verdict, a stable host or an uninterrupted six-hour run. The following observations belong to their original revisions.

## Historical rehearsal at `50c9442`

**HOLD.** The clean candidate `50c9442` passed a fresh repair and recovery rehearsal. Bearer authentication worked and 41.16 GiB remained available after testing. The refund candidate still needs its own PR verdict. Two model loads failed during the first sample and swap reached zero free. The six-partition retry passed. That rehearsal did not launch qualification, publish a branch, open a PR or merge one.

[Launch report and publication record](../../runs/launch/50c9442.md) · [Machine-readable results](../../runs/launch/50c9442.json) · [Delivery plan](PLAN.md)

## Launch review on 21 December

- **Candidate.** The live remote and tracking ref agreed on `cfe7314`. The four reviewed commits were `c0ebbaa`, `d32e10a`, `bc402cb` and `50c9442`. The report pins the last of these. A later report commit changes the tree. Check the exact intended head before publishing or qualifying it.
- **SonarQube Cloud.** A seven-day token validated on the EU instance. The historical Compute Engine request changed from 401 to 404 for the PR component ID. The project key returned 200. The v2 analysis, gate and GitHub check agreed for spike PR #1 only. The verifier correctly rejected it for the refund checkout. Main `6e2cc82` passed independently.
- **Repair.** In private run `refund-L057XQ`, Omega coordinated two accepted Tirion edits. One tool error and one denial occurred during the key edit. After SIGKILL a new worker restored verification without repeating the edits, rejected the wrong key and the reverted repair, checked 3,354 schedules and finished 107,328 boundary histories. The generated test used different example IDs. Both regression cases passed against both corrected keys. The release digest matched before and after.
- **Machine.** The first width-six exercise failed before replay after two 60-second client disconnects. A fresh retry completed 643,968 histories in 55.043 seconds. The repair sampled just 601 MiB of available RAM at its lowest point. No storage cleanup or swap changes were made. Short prompt-free execution does not establish six-hour stability.
- **Checks.** The 17 refund and 26 night tests passed, with no failures or skips. Standalone Sonar decisions and run-directory checks also passed. The earlier production build and browser results below retain their original revision.

## What the evidence establishes

| Area | Demonstrated result | Evidence and limits |
| --- | --- | --- |
| Refund replay | Seed 2 with a one-fault budget produces a duplicate at event 8. The defective worker posts 800 cents and the corrected worker posts 500. | [Fixture](../../tests/refunds/fixtures.mjs) and [tests](../../tests/refunds/replay.test.mjs). Fresh in-memory ledger, synthetic orders only. |
| Business oracle | Checks posted amounts, identity, authorization and capture limits immediately. Checks missing posts after every entitlement has been acknowledged. | [Independent observations](../../tests/refunds/oracle.test.mjs) include misleading balances, swapped postings and a wrong partial refund. Pending work can remain inconclusive. |
| Search and verification | The search reduces a three-attempt history to two. The verifier rejects a key that suppresses valid refunds and detects removal of the fix. | [Witness](../../engine/witness.mjs), [verifier](../../engine/verification.mjs) and [night contracts](../../tests/night/contracts.mjs). Reduction preserves the observed failure within bounded search. |
| Omega and Tirion | Two model-backed roles participated in a short repair drill. Tirion wrote a key and regression case. After restart both edits were reused, verification finished and another batch completed. | [Refund drill](../../runs/milestone/README.md). Recorded before the expanded replay at `7a63291`. The current tests check the saved evidence offline. |
| Campaign integrity | Only explicit passed replays with complete ordered schedules, correct counts, coordinates and receipt identity advance the frontier. Finished Omega checkpoints are checked again. | [Campaign](../../engine/campaign.mjs) and [frontier](../../engine/frontier.mjs). Partition zero retained all three original sample counts. |
| Local smoke | `smoke-5gCVwh` finished boundary 0 and shared 0 in 18.833 seconds, 214,656 histories total. | [Receipts](../../runs/qualification/verification-bc402cb.json) from `bc402cb`. The main reference grants no candidate or duration credit. |
| Campaign recovery | `smoke-hppyxE` resumed from audit after SIGKILL immediately after receipt publication. One byte-identical receipt supplied 107,328 histories once. | Both closed runs rejected resume. Reconciliation and file hashes matched. See [durability limits](../qualification.md#what-survives-interruption). |
| SonarQube Cloud | Main passed for `6e2cc82`. The v2 PR lookup and both gate views agreed for spike PR #1 at `cd1c26c`. | [Gate protocol](../qualification.md#revision-and-gate-evidence). The spike checked remote metadata only. The exact refund checkout still needs its own analysis and matching GitHub check. |
| Workbench | Seven demo views, replay controls, local review choices and responsive themes work. | [Browser acceptance](../design/UI_ACCEPTANCE.md). The UI reads [sample records](../../src/data.ts). The runner writes a separate Markdown report. Live evidence and proposal generation are pending. |

## Earlier verification snapshot

The replay implementation dates to `7a63291`. The repair archive predates it. The qualification fixes build on published `cfe7314` and the [earlier local measurements](../../runs/qualification/evidence.json) at `c0ebbaa`. The checks below ran on the clean implementation commit `bc402cb`. The following evidence commit changes the source tree and needs a fresh release identity before qualification.

| Check | Result on 20 December |
| --- | --- |
| `npm run test:refunds` | 17 passed, including all 3,354 schedules in the three-entitlement case |
| `npm run test:night` | 26 passed, including the six original contracts, all campaign samples, PR decisions, release and directory checks and five forced interruptions |
| `npm run spike:verify` | The original sponsor drill's checkpoints, journal and edit digest agreed |
| `CHROME_BIN=/usr/bin/google-chrome npm test` | Both type checks, production build, refund and night suites, standalone gate and directory checks, five divergence checks and browser suite passed |
| Oxlint 1.94.0 | Zero errors and warnings on 14 engine, sponsor and night test files |
| Earlier repeated `npm run --silent demo:refunds` | Byte-identical JSON on Node 24.21.0, SHA-256 `7cbdb1c365c8e2ec927846e331a3ffa6c6773f9237f45b101c3eb9deb6989536` |

### Campaign sample

Partition zero of each [campaign family](../../engine/campaign.mjs) passed with the corrected key. Each history pairs one amount coordinate with one delivery schedule. These counts overlap earlier exercises and should be reported separately.

| Family | Amount pairs | Schedules per pair | Histories checked |
| --- | ---: | ---: | ---: |
| Shared local IDs across orders | 32 | 3,354 | 107,328 |
| Split partial refunds | 32 | 10,464 | 334,848 |
| Delimiter collisions and capture boundaries | 32 | 3,354 | 107,328 |
| **Sample total** | | | **549,504** |

To repeat this sample locally from the repository root, use Node 24. The command runs the deterministic engine without starting agents.

```sh
node --input-type=module <<'NODE'
import { families, runBatch } from './engine/campaign.mjs'
import { refundKey } from './apps/payments/key.mjs'

for (const family of families) {
  const result = runBatch(refundKey, family, 0)
  console.log(result)
  if (result.status !== 'passed' || result.end !== 32 || result.checked !== 32 * result.schedules) process.exitCode = 1
}
NODE
```

## What still blocks qualification

- Verify the final candidate task PR into main before Ashwath merges it. Bind the exact PR head and base to the checkout, v2 analysis ID, gate conditions and GitHub check. Repeat verification if the checkout changes. Keep the post-merge main check independent.
- Repeat cold and warm starts with competing work quiet. Verify sustained memory headroom, AC power, lid and sleep behavior, network and uninterrupted operation. Recheck at least 8 GiB available after rehearsal. See the [owner checklist](PLAN.md#1-prepare-the-qualification-run).
- Preserve the short runs separately. Both overnight exercises still require their own evidence.

Update this snapshot when a checkpoint, run or cloud verdict changes. Include the tested revision, command, bounds and evidence location. Keep remaining work in [PLAN.md](PLAN.md) and preserve the original records.
