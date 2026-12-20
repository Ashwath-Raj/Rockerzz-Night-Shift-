# ProofShift project state

**20 December 2026 · milestone/refund-replay**

The refund regression is reproducible offline. A short repair drill recovered after a worker kill. **Overnight qualification is pending.** The next decision is whether the runner can prove which revision it tested and preserve an uninterrupted run. See the [delivery plan](PLAN.md).

## What the evidence establishes

| Area | Demonstrated result | Evidence and limits |
| --- | --- | --- |
| Refund replay | Seed 2 with a one-fault budget produces a duplicate at event 8. The defective worker posts 800 cents and the corrected worker posts 500. | [Fixture](tests/refunds/fixtures.mjs) and [tests](tests/refunds/replay.test.mjs). Fresh in-memory ledger, synthetic orders only. |
| Business oracle | Checks posted amounts, identity, authorization and capture limits immediately. Checks missing posts after every entitlement has been acknowledged. | [Independent observations](tests/refunds/oracle.test.mjs) include misleading balances, swapped postings and a wrong partial refund. Pending work can remain inconclusive. |
| Search and verification | The search reduces a three-attempt history to two. The verifier rejects a key that suppresses valid refunds and detects removal of the fix. | [Witness](engine/witness.mjs), [verifier](engine/verification.mjs) and [night contracts](tests/night/contracts.mjs). Reduction preserves the observed failure within bounded search. |
| Omega and Tirion | Two model-backed roles participated in a short repair drill. Tirion wrote a key and regression case. After restart both edits were reused, verification finished and another batch completed. | [Refund drill](runs/milestone/README.md). Recorded before the expanded replay at `7a63291`. The current tests check the saved evidence offline. |
| Campaign runner | A local smoke run completed two campaigns and 214,656 histories in 65.719 seconds. | The run used revision label `smoke`. Its original files remain under ignored `runs/local/`. It supplies no six-hour or pinned-revision evidence. |
| SonarQube Cloud | The main check passed for `6e2cc82`. That analysis counted zero new lines, ten overall security findings and one code smell. The earlier PR also has a recorded failure and correction. | [Main receipt](runs/milestone/main.json) and [PR history](docs/sponsor-spike.md#pull-request-check). The refund branch still needs a verdict for its own revision. |
| Workbench | Seven demo views, replay controls, local review choices and responsive themes work. | [Browser acceptance](UI_ACCEPTANCE.md). The UI reads [sample records](src/data.ts). The runner writes a separate Markdown report. Live evidence and proposal generation are pending. |

## Verification snapshot

The replay implementation is at `7a63291`. The runner, saved drill and offline contracts are tracked from `b8ba7a1`. These are code checkpoints. The archived drill has its own timestamps and workflow IDs.

| Check | Result on 20 December |
| --- | --- |
| `npm run test:refunds` | 17 passed, including all 3,354 schedules in the three-entitlement case |
| `node --test tests/night/contracts.mjs` | 6 passed, including enumeration of 499,500 distinct amount pairs and the saved recovery check |
| `npm run spike:verify` | The original sponsor drill's checkpoints, journal and edit digest agreed |
| `CHROME_BIN=/usr/bin/google-chrome npm test` | Both type checks, Vite build, refund suite, archived gate checks, directory checks, divergence checks and browser suite passed |
| Oxlint 1.94.0 | Zero errors and warnings across 11 payment, refund engine and regression files |
| Repeated `npm run --silent demo:refunds` | Byte-identical JSON on Node 24.21.0, SHA-256 `7cbdb1c365c8e2ec927846e331a3ffa6c6773f9237f45b101c3eb9deb6989536` |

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
  if (result.end !== 32 || result.checked !== 32 * result.schedules) process.exitCode = 1
}
NODE
```

## What still blocks qualification

- The [runner](engine/night.mjs) expects a root `release.json` for qualification and resume. No release is pinned in this checkout. The current runner reads a revision label and separately checks remote main. It does not enforce agreement with the checkout or a candidate analysis.
- The runner uses a fixed qualification directory. Separate attempts need isolated evidence, a way to reconcile interrupted work and an integrity check for the completed archive.
- The six-hour run and separate overnight recovery campaign have no completed evidence here. Rehearse the updated branch with the intended model and check available storage before launch.

Update this snapshot when a checkpoint, run or cloud verdict changes. Include the tested revision, command, bounds and evidence location. Keep remaining work in [PLAN.md](PLAN.md) and preserve the original records.
