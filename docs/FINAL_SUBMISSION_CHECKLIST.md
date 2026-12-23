# NIGHT SHIFT release and submission checklist

## Final handoff

- [x] The [six-hour run](../runs/qualification/qualification-GwFlah/README.md) completed on `63d0407`. Keep its original SHA on screen.
- [x] A live hosted repair and restart passed on `8d54a52`. See [the morning report](../REPORT.md) for the verification results.
- [x] The demo video shows the hosted repair `repair-Ygab0g` stopping and resuming at the same checkpoint.
- [x] Both registrations are confirmed, and the Tirion and Omega feedback is written.
- [ ] Check the repo, SonarQube, log and video links while signed out. The owner submits the form and keeps the confirmation.

The [published schedule](https://www.wemakedevs.org/hackathons/nightshift/schedule) lists **23 December 2026 at 23:59 IST (18:29 UTC)**. Use the [event instructions](https://www.wemakedevs.org/hackathons/nightshift) for the required footage and feedback. The launch and recovery procedures below are for future runs.

### Public submission criteria

| Requirement | Evidence or remaining action |
| --- | --- |
| Public repository created during the event, with README and open-source license | The project repository was created on 20 December. Use the [README](../README.md) and [MIT license](../LICENSE). Review any new files for credentials before publishing. |
| Tirion and Omega | [Tirion build receipts](../runs/milestone/tirion-build.json), [Omega recovery evidence](../runs/milestone/README.md) and [tool attribution](../README.md#team-and-credits). The project owner reports that organizers approved Tirion eligibility. |
| SonarQube Cloud quality gate | Use the [main project link](https://sonarcloud.io/dashboard?id=Ashwath-Raj_Rockerzz-Night-Shift&branch=main). Verify the exact current main SHA after the last merge. |
| Unattended run log of at least six hours | [Published log](../runs/qualification/qualification-GwFlah/events.jsonl) and [terminal transcript](../runs/qualification/qualification-GwFlah/terminal.log) cover 6 h 2 min 5 s on `63d0407`. Use that revision when describing the result. |
| Video at most three minutes | Capture Tirion building, Omega agents working, and the full process stop and restart. The README loop shows the deterministic refund example. [Video shot list](RECORDING.md#shot-list). |
| Tirion and Omega feedback | Complete both tools' feedback in the submission flow. Include which steps passed, the earlier timeouts and what would improve troubleshooting. |
| Team and declarations | The owner confirms both registrations, team membership, creation dates and rights to the project materials. The [submission portal](https://www.wemakedevs.org/hackathons/nightshift/submit) requires sign-in to inspect its actual fields. |

The [public rules](https://www.wemakedevs.org/hackathons/nightshift/rules) accept a qualifying run during the event and link the quality gate requirement to current main. The published run already covers the six-hour requirement. If the team chooses to run a fresh qualification, budget six hours plus the runner's one-minute margin, the final campaign, evidence review and upload time.

## Before a future launch

- [ ] Both team members confirm individual registration, one team each, work ownership, permitted sample data and creation of the code, agents and Sonar project inside the event window starting 17 December 00:01 IST.
- [ ] Retain an organizer message if available. The project owner reports approval for Tirion eligibility. Disclose Codex and Claude Code and separate Tirion build receipts from runtime sessions.
- [ ] Independently review the local commit and its changes. Any publication, PR, approval or merge is a separate human-controlled step. No CLI here performs those actions. Record exact head, base, repository, project, changed paths, current main and distinct PR analysis IDs, checks and timestamps. Retain an actual human review URL, identity, head and decision. Verify actual merge commit and containment on current main separately.
- [ ] Confirm the [public repository](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-) has its license, current README and no secrets. Check [public SonarQube Cloud main](https://sonarcloud.io/dashboard?id=Ashwath-Raj_Rockerzz-Night-Shift&branch=main) on the actual revision. Keep the event gate intact. A local branch cannot inherit an earlier green result.
- [ ] Use a separate clean checkout. Follow the [cross-platform setup and smoke procedure](TEAM_RUN.md). On native Ubuntu use the native AC path and omit the Windows bridge. Use the same private environment in every process. Ensure the exact model digest, executable versions, sandbox and dependencies are stable. Check disk on the actual evidence filesystem. Do not mount a different volume below the checkout.
- [ ] Rehearse a cold and warm smoke and a separate real repair. Check every log, resource pressure, continuing work and throughput. A disconnected model, clock jumps, thermal throttling or sustained swapping means hold. Keep at least 8 GiB free after rehearsal, power connected, sleep and lid interruptions prevented, network stable, and all automatic restarts or approval prompts out of the interval. No concurrent heavy jobs. Obtain the [physical record](WINDOWS_TEAMMATE_VALIDATION.md) before claiming Windows readiness.
- [ ] Freeze the exact release and private run location. Do not alter files, dependencies, model, environment or main during the run. Clean audit and personal evidence files stay in the original checkout.

## Uninterrupted qualification · P0-2

The organizers require at least six consecutive hours of meaningful autonomous work with a log. No answering prompts, supplying decisions or splicing attempts. The additional minute, AC, disk, checks, partition policy and gap limits below are ProofShift controls.

Use the [operator guide](TEAM_RUN.md) for host setup and collection. Prefer final published main. Use the reviewed SHA for that checkout. These read-only checks must succeed before considering launch. If main is still the older baseline, hold.

```bash
read -rp 'Reviewed full main SHA: ' RELEASE
(
  set -eu
  [[ "$RELEASE" =~ ^[0-9a-f]{40}$ ]]
  test "$(git rev-parse HEAD)" = "$RELEASE"
  test "$(git rev-parse origin/main)" = "$RELEASE"
  test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$RELEASE"
  test -z "$(git status --porcelain)"
  df -h .
  free -h
  bash scripts/proofshift-wsl.sh qualify-check
)
```

**Only after all checks above pass**, in the same stable terminal on frozen main run

```bash
umask 077
node --env-file-if-exists=.env.local engine/night.mjs qualify main
```

The runner prints a new path under `runs/local/qualification-XXXXXX`. It stops at the end of a completed campaign past six hours plus one minute. The seven-hour planning target is separate. For the existing PR mode only, a reviewed exact PR checkout with a matching open PR, current main base and both live gates uses `node --env-file-if-exists=.env.local engine/night.mjs qualify pr "$PR" "$BASE"`. PR evidence never certifies a later main. The main-only helper cannot preflight PR scope. The runner performs its own checks at launch and closure.

A successful qualification must bind the same manifest at launch and closure, both quality observations, valid opening AC and disk, monotonic and UTC samples, linked Omega calls and checkpoints, completed disjoint partitions, reconstructed totals and work through the end. Runtime sampling faults over 30 seconds stick. Stored samples target 60 seconds, with a replay limit of 150 seconds. Work must remain within a 180-second provider timeout plus 60 seconds for dispatch and I/O between verified events. These thresholds help detect gaps. File consistency cannot independently prove a person never intervened. Inspect the full timeline. A failed or interrupted attempt gets its own archive and zero qualification credit. A resume cannot extend it.

After the original process exits, inspect the exact ID. This rechecks the saved records using the same source, environment and platform. A missing or ambiguous record means hold.

```bash
read -rp 'Qualification ID: ' RUN
(
  set -eu
  [[ "$RUN" =~ ^qualification-[a-zA-Z0-9]{6}$ ]]
  node --env-file-if-exists=.env.local --input-type=module -e "import {readRun} from './engine/projection.mjs'; const r=readRun(process.argv[1]); if(r?.kind!=='qualification'||r.integrity!=='verified') throw Error('Hold'); console.log(r.id,r.start,r.result)" "$RUN"
  node --env-file-if-exists=.env.local engine/handover.mjs "$RUN"
  umask 077
  archive="$HOME/ProofShift-archive-$RUN"
  mkdir "$archive"
  cd "runs/local/$RUN"
  find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum > "$archive/files.sha256"
  sha256sum --quiet -c "$archive/files.sha256"
)
```

Preserve this frozen checkout and a private backup. Keep the original files immutable. Copy only reviewed, scrubbed logs into the publication package under runs/ with explicit SHA, run ID and timezone. Reconcile the public extract to originals. Exclude secrets, personal data, unreviewed model content and private paths. Include timestamped agent work, gate scope, failures, activity gaps, counts and source references. A summary, test fixture or checksum alone is insufficient. If publishing evidence changes main, keep the actual qualification SHA visible and recheck the new main gate. Rehearse and requalify any newly selected release.

## Independent recovery under load · P1-6

Use a different clean checkout, terminal, run ID and private storage. Keep the qualification archive unchanged. Follow [PLAN section 3](history/PLAN.md#3-demonstrate-recovery-under-load), originally targeted for 22 December 20:00 to 23 December 03:00 IST. Record real elapsed time, load and processes. A short exercise cannot substantiate an overnight run.

1. **Worker only.** Run `node --env-file-if-exists=.env.local engine/repair.mjs drill` in a fresh workspace. The supervisor terminates its worker at verification and starts a replacement. Capture the old and new PIDs, two accepted edits, checkpoint, witness, failed hypotheses, hashes, additional independent batch and no repeat publication. This is the narrower drill.
2. **Full program.** In a second new run start `node --env-file-if-exists=.env.local engine/repair.mjs start` in a dedicated foreground terminal. In a second terminal in this same recovery clone follow the printed ID. Never terminate other applications or any real evidence run. Wait until the verifier starts after both receipts and the saved next step is verify. Interrupt that foreground job with Ctrl+C, which targets its terminal process group. Confirm supervisor and worker are both gone and result.json is absent. If it finished, retain the outcome and use another fresh run. If an owner survives, wait for exit. An operator stop file is permanent and unsuitable for this exercise.
3. **Prove continuity.** After interruption and before resuming, run the commands below. Keep a screen recording. Verify the two edit hash entries, Tirion sessions, saved witness, journal lineage, checkpoint, source and tools. Start a new process and compare again. Require no new edit or inference, one completed verification effect and new batch work. Preserve any hold without editing the record.
4. **Host reboot if separately required.** PLAN describes forced termination during verification. It does not itself require a reboot. To claim one, schedule a safe dedicated host outage only with owner authorization, after the interrupted state is persisted, other work saved and the qualification archive protected. Record boot IDs with `cat /proc/sys/kernel/random/boot_id` before and after. Restore the same WSL distribution, AC bridge, model, paths and release, then run the same checks. A terminal restart proves only process recovery.

```bash
read -rp 'New interrupted repair ID: ' ID
(
  set -eu
  [[ "$ID" =~ ^repair-[a-zA-Z0-9]{6}$ ]]
  dir=".proofshift/repairs/$ID"
  test ! -e "$dir/result.json"
  test ! -e "$dir/stop.json"
  jq -e '.nextNodeIds == ["verify"]' "$dir/checkpoint.json"
  private=$(mktemp -d)
  sha256sum "$dir"/{start.json,release.json,task.json,witness.json,key.mjs,retry.test.json,key.mjs.receipt,retry.test.json.receipt} > "$private/before.sha256"
  jq -s -e '[.[]|select(.event=="edit.accepted")]|length==2' "$dir/events.jsonl"
  n=$(wc -l < "$dir/events.jsonl")
  node --env-file-if-exists=.env.local engine/repair.mjs resume "$ID"
  sha256sum -c "$private/before.sha256"
  tail -n "+$((n+1))" "$dir/events.jsonl" | jq -s -e 'map(.event) as $e | ($e|index("omega.resume")!=null) and ($e|index("batch.completed")!=null) and ($e|index("verification.passed")!=null) and ($e|index("edit.accepted")==null) and ($e|index("agent.request")==null) and ($e|index("tirion.started")==null)'
  node --env-file-if-exists=.env.local engine/handover.mjs "$ID"
)
```

Recheck `sha256sum --quiet -c "$HOME/ProofShift-archive-$RUN/files.sha256"` from the original qualification run directory. Keep the two timelines separate. Record any missing records, repeated work, service failure, checkpoint mismatch or gap explicitly.

## Film, feedback and delivery · P0-5

- [ ] **0–25 seconds.** Show the seeded refund failure, lost acknowledgement, duplicate and business invariant. Explain the bounded simulator. Use real timestamps and run IDs. If showing a fixture, keep its label visible.
- [ ] **25–65 seconds.** Show actual Tirion building and writing the constrained patch or test. Show Omega choosing work, reproducing the witness and rejecting a bad hypothesis. Keep tokens and private paths off screen.
- [ ] **65–115 seconds.** Stop the full program and visibly restart it with the same ID. Show the saved next step, unchanged accepted hashes and fresh verification. Label a worker-only kill separately. No synthetic clocks.
- [ ] **115–155 seconds.** Show the genuine six-hour log, distributed work, independent checks and Moth handover. Show any failures or missing approvals. Use Run evidence as the primary route. Separate the rehearsal, repair and qualification IDs.
- [ ] **155–175 seconds.** Show the actual Sonar main gate with matching revision. Label candidate status separately. Explain pending human decisions and the limits of a single-seed proposal. Keep total length at or below three minutes. Verify playback logged out.
- [ ] Submit honest feedback for **both Tirion and Omega** covering successes, failures and missing capabilities. Preserve feedback confirmation.
- [ ] Complete the current [event page](https://www.wemakedevs.org/hackathons/nightshift) fields, including project name and description, team and registered members, public repository and license, public Sonar project, timestamped run log, demo video, authorship/tool disclosure and any required declarations. Check links without a signed-in account. Social sharing is optional. Verify the live form for additional fields.
- [ ] Submit before the deadline and retain the final receipt, URL or ID and timestamp. Record who confirmed it. All boxes here are pending until their corresponding evidence exists.
