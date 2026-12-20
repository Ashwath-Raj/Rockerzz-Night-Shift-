# ProofShift project state

**20 December 2026 · milestone/refund-replay**

**Qualification on hold.** The reliability checkpoint `c0ebbaa` passed local replay, a clean two-campaign smoke and an independent process-kill recovery. The exact refund PR still needs a live verdict and the machine is below its launch disk budget. No six-hour run has started. See the [machine-readiness report](runs/qualification/README.md), [verification evidence](runs/qualification/evidence.json) and [delivery plan](PLAN.md).

## What the evidence establishes

| Area | Demonstrated result | Evidence and limits |
| --- | --- | --- |
| Refund replay | Seed 2 with a one-fault budget produces a duplicate at event 8. The defective worker posts 800 cents and the corrected worker posts 500. | [Fixture](tests/refunds/fixtures.mjs) and [tests](tests/refunds/replay.test.mjs). Fresh in-memory ledger, synthetic orders only. |
| Business oracle | Checks posted amounts, identity, authorization and capture limits immediately. Checks missing posts after every entitlement has been acknowledged. | [Independent observations](tests/refunds/oracle.test.mjs) include misleading balances, swapped postings and a wrong partial refund. Pending work can remain inconclusive. |
| Search and verification | The search reduces a three-attempt history to two. The verifier rejects a key that suppresses valid refunds and detects removal of the fix. | [Witness](engine/witness.mjs), [verifier](engine/verification.mjs) and [night contracts](tests/night/contracts.mjs). Reduction preserves the observed failure within bounded search. |
| Omega and Tirion | Two model-backed roles participated in a short repair drill. Tirion wrote a key and regression case. After restart both edits were reused, verification finished and another batch completed. | [Refund drill](runs/milestone/README.md). Recorded before the expanded replay at `7a63291`. The current tests check the saved evidence offline. |
| Campaign integrity | Only explicit passed replays with complete ordered schedules, correct counts, coordinates and receipt identity advance the frontier. Finished Omega checkpoints are checked again. | [Campaign](engine/campaign.mjs) and [frontier](engine/frontier.mjs). Partition zero retained all three original sample counts. |
| Local smoke | `smoke-ZuRViu` completed boundary and shared in 52.084 seconds, 214,656 histories total. | [Reviewed evidence](runs/qualification/evidence.json). Release pinned to `c0ebbaa`. A main-only reference was used. Zero qualification credit. |
| Campaign recovery | `smoke-HHDBgo` resumed after SIGKILL between receipt and frontier. The receipt was byte-identical and 107,328 histories counted once. | Unique IDs, exclusive writer, release revalidation and closed-run refusal. See [durability limits](docs/qualification.md#what-survives-interruption). |
| SonarQube Cloud | The main check passed for `6e2cc82`. That analysis counted zero new lines, ten overall security findings and one code smell. The earlier PR also has a recorded failure and correction. | [Main receipt](runs/milestone/main.json) and [PR history](docs/sponsor-spike.md#pull-request-check). The refund branch still needs a verdict for its own revision. |
| Workbench | Seven demo views, replay controls, local review choices and responsive themes work. | [Browser acceptance](UI_ACCEPTANCE.md). The UI reads [sample records](src/data.ts). The runner writes a separate Markdown report. Live evidence and proposal generation are pending. |

## Verification snapshot

The replay implementation dates to `7a63291`. The short repair archive predates it. The reliability work starts at published `cfe7314` and the fresh measurements refer to the local implementation commit `c0ebbaa`. The subsequent documentation commit changes the tree and requires a new release identity.

| Check | Result on 20 December |
| --- | --- |
| `npm run test:refunds` | 17 passed, including all 3,354 schedules in the three-entitlement case |
| `npm run test:night` | 22 passed, including the six original contracts, all campaign samples, PR decisions, release and directory checks and five forced interruptions |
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

- The PR verifier rejects missing or conflicting evidence. Only the unrelated spike PR was open. Its authenticated Compute Engine lookup returned HTTP 401 without credentials. Validate the API binding and candidate verdict live before launch. Main alone cannot qualify a PR.
- Free space at smoke start was 5.94 GiB against the 7 GiB launch budget. Swap was nearly full. Confirm sustained operation and suspend behavior under qualification load.
- Run the full repair rehearsal on the intended release. The uninterrupted qualification and separate overnight recovery exercise still need independent evidence. Follow the [run protocol](docs/qualification.md).

Update this snapshot when a checkpoint, run or cloud verdict changes. Include the tested revision, command, bounds and evidence location. Keep remaining work in [PLAN.md](PLAN.md) and preserve the original records.
