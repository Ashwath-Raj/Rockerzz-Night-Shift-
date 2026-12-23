# Submission checklist and demo order

> Historical planning snapshot. For current commands, evidence states and deadlines use the [final submission checklist](../FINAL_SUBMISSION_CHECKLIST.md).

Checked against the [official NIGHT SHIFT page](https://www.wemakedevs.org/hackathons/nightshift) on 21 December 2026. Its separate Rules tab was not reviewed for this list. Submissions close **23 December 2026, 23:59 IST**.

## Past receipts and current results

| Evidence | What it is | Current? |
| --- | --- | --- |
| [runs/milestone/](../../runs/milestone/README.md) | Short Omega and Tirion repair drill with a worker kill, 20 December | Past receipt. Tests re-check it offline. Not a fresh live run |
| [runs/milestone/tirion-build.json](../../runs/milestone/tirion-build.json) | Tirion sessions that wrote the sample worker and seeded key | Past receipt |
| [runs/qualification/](../../runs/qualification/README.md) | Host smoke and process-kill recovery | Past receipt. No qualifying six-hour run yet |
| Workbench demo pages (Overview to Evolution) | Fixture data for the design | Not live evidence. The Run evidence page is the only view of real runs |
| PRs #2–#13, #15, #16 | SonarCloud and Linux CI (full `npm test`) passed on each PR head on 21 December | Current, but not yet merged into main. Main's own gate still fails until #15 merges |

## Required items

| Requirement (official page) | Status | Owner | Evidence or next step |
| --- | --- | --- | --- |
| Public repo started during the event | Done | Ashwath | This repository |
| README explains the agents and how to run them | Done | Udbhav | [README](../../README.md) |
| Other AI tools listed in README | Done | Udbhav | [README · Team](../../README.md#team-and-credits) |
| Tirion is the main build tool | **Approved, as reported by the team** | Team | Tirion wrote the worker, key, helpers and live repair edits. Codex and Claude Code wrote most of the runner, workbench and tests. The team holds the organizers' written approval |
| Agents run on Omega | Done for the drill | Ashwath | Cartographer and Investigator in `engine/team.mjs`; re-run live for the video |
| SonarQube Cloud gate passing on main | Pending | Ashwath | Merge #15 and #16, then #2–#13 in order ([integration order](TEAMMATE_ROADMAP.md#integration-order)); confirm the gate on the resulting main (E01, E02) |
| Six-hour unattended run log in `runs/` with timestamps | Pending | Udbhav | Needs the Linux host. `node engine/night.mjs qualify` (E03). Answering an agent counts as touching it |
| Pull-the-plug test, shown in the video | Drill done, final pending | Udbhav | Repeat on the release candidate (E04). Finalist judges may run it themselves |
| Demo video, 3 minutes or less | Pending | Ashwath | Order below (D03) |
| Feedback form on Tirion and Omega | Pending | Both | Submit through the event page (D04) |
| Every team member registered on WeMakeDevs | **Confirm** | Both | Teams of up to 4 |
| Social posts (optional prize) | Optional | Either | Must be live before the deadline |

## Demo order (target 170 seconds)

1. **0:00–0:20** The problem: a lost acknowledgement makes the seeded worker pay refund A twice. Open the incident page and the oracle's duplicate.
2. **0:20–0:50** Tirion building: a real `node engine/repair.mjs drill` with the Tirion session visible as it writes `key.mjs` and the regression case.
3. **0:50–1:20** Omega at work: the Cartographer picks the fault, the Investigator picks an identity, then the deterministic challenge rejects the wrong keys.
4. **1:20–1:50** Pull the plug: kill the worker during verification, restart with `resume`, and show that neither Tirion edit repeats.
5. **1:50–2:20** Independent check: 3,354 schedules pass, the reverted and missing-refund variants fail, then the SonarQube Cloud gate on main.
6. **2:20–2:50** Six-hour evidence and the morning view: the Run evidence page with the qualifying run, its step list, the accepted diff and the inactive improvement proposal.

Label anything recorded earlier as a past receipt on screen. Show no tokens, private paths or invented links.
