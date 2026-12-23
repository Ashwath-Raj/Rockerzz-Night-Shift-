# Refund repair and recovery drill

**20 December 2026 · 17:11:55–17:12:42 UTC**

This short local exercise tested whether a new worker could finish verification after the original worker died. The [final checkpoint](checkpoint.json) records `local-pass` and `sonar: pending`. The [overnight qualification and recovery runs](../../docs/history/PLAN.md) require separate evidence.

## Verify the archive offline

From the repository root with Node 24, run the six contracts.

```sh
node --test tests/night/contracts.mjs
```

The [last test](../../tests/night/contracts.mjs) checks the kill, resume ID, completed steps, digests of both checked-in edits, absence of repeated edit and agent requests after restart, subsequent batch and successful exit. The other five tests exercise the current code. This command reads the archive without invoking a model.

| UTC | What to inspect |
| --- | --- |
| 17:11:55 | [Main analysis](main.json) supplied the starting signal. Cartographer prioritized lost acknowledgements. The [witness](witness.json) reduced three delivery attempts to two for refund B, worth 200 cents. |
| 17:11:56 | The Investigator suggested delivery identity. The [event log](events.jsonl) shows that the deterministic probe rejected it for duplication and rejected amount identity for missing a valid refund. Order plus entitlement passed. |
| 17:12:36 | Tirion had produced [the key](../../apps/payments/key.mjs) and [regression case](../../apps/payments/retry.test.json). The [saved checkpoint](before-kill.json) lists `verify` next. The supervisor killed worker 65500 after verification began. |
| 17:12:41 | Worker 66375 resumed from the saved checkpoint. Both edit hashes match. The verifier rejected an overbroad key and detected the duplicate after reverting the repair. |
| 17:12:42 | The [verification record](verified.json) shows 3,354 schedules followed by 107,328 boundary histories. The final checkpoint has no pending nodes. |

The [tool journal](journal.jsonl) records one completed repair. Its last entry is the interrupted verification start. The resumed completion appears in the event log and final checkpoint. The [build receipts](tirion-build.json) record earlier development sessions, including a cancelled oracle draft. They are separate from the runtime edits.

The archive predates the expanded replay at `7a63291`. Its compact witness duplicates **B** at attempt 1. The [seed 2 demo](../../README.md#replay-the-refund-regression) duplicates **A** at event 8. Each uses its own numbering and inputs.

## Run a fresh drill

For local inference, follow the [Linux, Ollama and Tirion setup](../../docs/sponsor-spike.md#reproduce-the-spike) and install dependencies with `npm ci`. The [team](../../engine/team.mjs) uses `gemma4:e2b-it-q4_K_M` on loopback. The [repair supervisor](../../engine/repair.mjs) also reads public GitHub and SonarQube Cloud data for remote main.

| Command from the repository root | Effect |
| --- | --- |
| `node engine/repair.mjs drill` | Creates a private repair directory, generates both edits, kills its own child during verification, then resumes automatically. |
| `node engine/repair.mjs start` | Starts a separate repair without the forced interruption. |
| `node engine/repair.mjs resume` | Opens the latest repair named by `.proofshift/latest-repair`. Use it for an interrupted run before starting another. An unresolved edit intent requires reconciliation. |
| `node engine/night.mjs smoke` | Runs two short Omega campaigns using the checked-in key. Writes progress, events, receipts and a report under a new `runs/local/smoke-*` directory. |

Use one repair supervisor at a time because the latest-run pointer is shared. New inference results may vary. Inspect the printed directory for the timeline, checkpoint, witness and verified output. Keep private workspaces out of Git and review any evidence copies before publication.
