# Six-hour qualification · qualification-GwFlah

`window-complete`, `qualified: true`. Unattended from 2026-12-22 07:30:07 to 13:32:12 UTC (6 h 2 min) on main `63d0407`.

- 448 Omega campaigns, 493,265,664 simulated refund histories. No payments were sent.
- 362 power samples, all on AC. Longest gap between entries in `events.jsonl` is 61 seconds.
- The main SonarQube gate passed at the start and the end.
- `scripts/collect-run.sh verify` reported `integrity: verified`.

| File | Contents |
| --- | --- |
| [events.jsonl](events.jsonl) | Timestamped run log, an exact copy of the original |
| [terminal.log](terminal.log) | Everything the run printed, with one local folder path removed |
| [start.json](start.json), [result.json](result.json) | Start record and final result, exact copies |

The campaign checkpoints and full archive are kept privately. These files alone cannot be replayed by the verifier.
Earlier attempts on 21 December did not qualify. Two lost AC power and one was held because main moved.
