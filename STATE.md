# ProofShift project state

**20 December 2026 · milestone/refund-replay**

**Qualification on hold.** The code at `bc402cb` passed the local suites, a fresh two-campaign smoke and an independent Omega recovery after SIGKILL. The refund head still needs its own PR verdict. The machine also fell short of the 7 GiB launch budget. No six-hour run has started. See [machine readiness](runs/qualification/README.md), [verification evidence](runs/qualification/verification-bc402cb.json) and [next steps](PLAN.md).

## What the evidence establishes

| Area | Demonstrated result | Evidence and limits |
| --- | --- | --- |
| Refund replay | Seed 2 with a one-fault budget produces a duplicate at event 8. The defective worker posts 800 cents and the corrected worker posts 500. | [Fixture](tests/refunds/fixtures.mjs) and [tests](tests/refunds/replay.test.mjs). Fresh in-memory ledger, synthetic orders only. |
| Business oracle | Checks posted amounts, identity, authorization and capture limits immediately. Checks missing posts after every entitlement has been acknowledged. | [Independent observations](tests/refunds/oracle.test.mjs) include misleading balances, swapped postings and a wrong partial refund. Pending work can remain inconclusive. |
| Search and verification | The search reduces a three-attempt history to two. The verifier rejects a key that suppresses valid refunds and detects removal of the fix. | [Witness](engine/witness.mjs), [verifier](engine/verification.mjs) and [night contracts](tests/night/contracts.mjs). Reduction preserves the observed failure within bounded search. |
| Omega and Tirion | Two model-backed roles participated in a short repair drill. Tirion wrote a key and regression case. After restart both edits were reused, verification finished and another batch completed. | [Refund drill](runs/milestone/README.md). Recorded before the expanded replay at `7a63291`. The current tests check the saved evidence offline. |
| Campaign integrity | Only explicit passed replays with complete ordered schedules, correct counts, coordinates and receipt identity advance the frontier. Finished Omega checkpoints are checked again. | [Campaign](engine/campaign.mjs) and [frontier](engine/frontier.mjs). Partition zero retained all three original sample counts. |
| Local smoke | `smoke-5gCVwh` finished boundary 0 and shared 0 in 18.833 seconds, 214,656 histories total. | [Receipts](runs/qualification/verification-bc402cb.json) from `bc402cb`. The main reference grants no candidate or duration credit. |
| Campaign recovery | `smoke-hppyxE` resumed from audit after SIGKILL immediately after receipt publication. One byte-identical receipt supplied 107,328 histories once. | Both closed runs rejected resume. Reconciliation and file hashes matched. See [durability limits](docs/qualification.md#what-survives-interruption). |
| SonarQube Cloud | Main passed for `6e2cc82`. The v2 PR lookup and both gate views agreed for spike PR #1 at `cd1c26c`. | [Gate protocol](docs/qualification.md#revision-and-gate-evidence). The spike checked remote metadata only. The exact refund checkout still needs its own analysis and matching GitHub check. |
| Workbench | Seven demo views, replay controls, local review choices and responsive themes work. | [Browser acceptance](UI_ACCEPTANCE.md). The UI reads [sample records](src/data.ts). The runner writes a separate Markdown report. Live evidence and proposal generation are pending. |

## Verification snapshot

The replay implementation dates to `7a63291`. The repair archive predates it. The qualification fixes build on published `cfe7314` and the [earlier local measurements](runs/qualification/evidence.json) at `c0ebbaa`. The checks below ran on the clean implementation commit `bc402cb`. The following evidence commit changes the source tree and needs a fresh release identity before qualification.

| Check | Result on 20 December |
| --- | --- |
| `npm run test:refunds` | 17 passed, including all 3,354 schedules in the three-entitlement case |
| `npm run test:night` | 26 passed, including the six original contracts, all campaign samples, PR decisions, release and directory checks and five forced interruptions |
| `npm run spike:verify` | The original sponsor drill's checkpoints, journal and edit digest agreed |
| `CHROME_BIN=/usr/bin/google-chrome npm test` | Both type checks, production build, refund and night suites, standalone gate and directory checks, five divergence checks and browser suite passed |
| Oxlint 1.94.0 | Zero errors and warnings on 14 engine, sponsor and night test files |
| Earlier repeated `npm run --silent demo:refunds` | Byte-identical JSON on Node 24.21.0, SHA-256 `7cbdb1c365c8e2ec927846e331a3ffa6c6773f9237f45b101c3eb9deb6989536` |

### Campaign sample

Partition zero of each [campaign family](engine/campaign.mjs) passed with the corrected key. Each history pairs one amount coordinate with one delivery schedule. These counts overlap earlier exercises and should be reported separately.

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

- Only the unrelated spike PR was open at 23:47 IST. The published refund head `cfe7314` had zero Sonar checks. Verify the intended published head on its own open PR against the exact current main base.
- Free space at smoke start was 6.06 GiB against the 7 GiB launch budget. Recheck sustained memory, paging, network, disk use and sleep prevention with the six-partition campaign width.
- Run the full repair rehearsal on the intended release. The uninterrupted qualification and separate overnight recovery exercise still need independent evidence. Follow the [run protocol](docs/qualification.md).

Update this snapshot when a checkpoint, run or cloud verdict changes. Include the tested revision, command, bounds and evidence location. Keep remaining work in [PLAN.md](PLAN.md) and preserve the original records.
