# Record ProofShift in under three minutes

The [event brief](https://www.wemakedevs.org/hackathons/nightshift) asks you to show Tirion building, Omega agents working and a real interruption followed by a restart. Use the **hosted repair** for that sequence. The **keyless rehearsal** works on its own for practicing the restart. If you use it on camera, include separate, genuine footage of Tirion and the agents.

## Rehearse without a model

Use Git and Node 24 on Windows, macOS or Linux. From an existing checkout with dependencies, start at `npm run evidence`. For a fresh copy run these commands in order.

```sh
git clone https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-.git ProofShift-recording
cd ProofShift-recording
npm ci --ignore-scripts
npm run evidence
npm run dev
```

Open the printed local URL. **Moth report** reads the published result and event log. Drag the slider to any of the 448 campaigns and follow its log link. The pages marked **Demo fixture** illustrate the incident with sample data. Keep that label in frame.

In a second terminal, in the same directory, run

```sh
npm run record
```

1. Film the before and after totals, 800 and 500 cents. The two edit hashes refer to archived Tirion work. Omega runs the current verifier on the checked-in files.
2. When the program prints the checkpoint and resume command, press **Ctrl+C** within 90 seconds. Show the terminal prompt returning. On Windows, confirm termination if the shell asks.
3. Copy the exact printed command, including its `take-` ID. The second process must show the same checkpoint fingerprint, a new PID, 107,328 newly checked histories and one completed refund step. Read the result in `.proofshift/recordings/<take-id>/result.json`.

A take uses a tool-only Omega workflow. It makes no inference requests and earns no qualification credit. Use a new take for a retake. A changed checkpoint, live original process or second restart will be refused.

## Record fresh agent work with Gemini

Use native Ubuntu, [Windows with WSL2](TEAM_RUN.md#windows-11) or [Mac with Lima](TEAM_RUN.md#mac-including-apple-silicon-or-other-linux-distributions). This path uses Linux file locks. Keep the checkout on the Linux filesystem. Use the Ubuntu system package commands in [step 2 of the operator guide](TEAM_RUN.md#2-install-and-test-inside-ubuntu), then follow the commands below. **Skip the Ollama and power setup** for this short repair.

Choose a **free-tier project with billing disabled** in [Google AI Studio](https://aistudio.google.com/apikey). Google lists [Gemini 3.1 Flash-Lite](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite) with free input and output on that tier. Availability and limits depend on the project. A billed project can incur charges. Google can use free-tier content to improve products. Use only the public seed and simulated records. Keep personal files and real payment data out of this workflow.

Inside Ubuntu, clone current main and run the following **before filming**. If Node 24.21.0 is already on PATH, `npm ci --ignore-scripts` suffices in place of `bash scripts/team.sh install`. If you already cloned the repo for the keyless rehearsal, use that clean checkout and start at the installation command.

```bash
cd "$HOME"
git clone --branch main --single-branch https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-.git ProofShift-recording
cd "$HOME/ProofShift-recording"
git rev-parse HEAD
bash scripts/team.sh install
export PATH="$PWD/.proofshift/tools/node/bin:$PATH"
bash scripts/team.sh tirion
```

Use your own Gemini key. The prompt below hides what you type and keeps the key in this terminal for the repair.

```bash
read -rsp 'Gemini key (hidden) ' GEMINI_API_KEY
echo
export GEMINI_API_KEY
npm run cloud -- check
```

For repeat runs you can put `GEMINI_API_KEY=<your key>` in the checkout's Git-ignored `.env.local` with permissions set to `chmod 600 .env.local`. If your key is currently stored as `GOOGLE_AI_API_KEY`, use the same value under the name `GEMINI_API_KEY`. An exported value takes precedence over the file.

The check validates the checkout, release files, Tirion credential binding and live main gate. It sends no model request and cannot confirm your quota. Keep this terminal for the repair. Run `npm run dev` in a separate terminal without the key. Never show the key, shell environment, private run directory or credentials in a video.

### Film the stop and restart

```bash
npm run cloud -- record
```

- Show **cartographer**, **investigator**, the duplicate and the two **Tirion wrote** lines. Omega chooses the fault and proposes an identity. Tirion edits the key and writes the regression case in isolated temporary workspaces.
- When **Omega saved** appears, film the checkpoint fingerprint and **next step verify**. Press **Ctrl+C** within 90 seconds to stop the entire foreground program. Wait for the shell prompt.
- Run the exact printed `npm run cloud -- resume repair-XXXXXX` command with your ID. Do not change any files, tools or branches between processes. Show the matching checkpoint, verification counts and recovery message. No fresh inference is needed at this checkpoint.
- Run `unset GEMINI_API_KEY`. Open **Local run evidence**, select your repair and show its two files, verification and pending candidate gate. The main gate covers main. The repair remains private for review. Keep the same clone and `.proofshift/repairs/<repair-id>/` for investigation.

### Send back the result

Send the clip, the Git SHA from `git rev-parse HEAD`, the new repair ID and the counts printed by the verifier. The live rehearsal passed 3,354 schedules and 107,328 boundary histories, with both edits retained. To review a text handover, run `node engine/handover.mjs repair-XXXXXX` with your ID. If the run stops early, send the failed stage and the error with credentials and private paths removed. Keep the original workspace and raw logs on the machine.

For a normal uninterrupted repair use `npm run cloud -- start`. The optional `npm run cloud -- drill` kills only the worker and resumes automatically. Neither replaces the full stop above. The separate six-hour workflow retains its original local profile. No recording command starts it.

### If a run stops early

| Symptom | Action |
| --- | --- |
| Missing key or access denied | Check the key in the current Ubuntu terminal and the project's model access. Never paste credentials into chat. |
| HTTP 429 or Tirion service failure | Preserve the failed ID. Check [project limits](https://ai.google.dev/gemini-api/docs/rate-limits) and wait for capacity. Keys on one project share quota. There is no automatic key rotation, alternate paid provider or local fallback. |
| Dirty tree, moved main or changed release | Leave the old clone intact. Start a new take from a fresh main clone. |
| Unresolved edit intent | Keep all records for manual reconciliation. Never delete the intent or claim a successful edit. |
| Insufficient time or no free access | Use the keyless rehearsal and existing genuine build footage. A screenshot or simulation alone cannot demonstrate a live agent run. |

## Shot list

| Time | Show | Suggested narration |
| --- | --- | --- |
| 0–20 s | Lost acknowledgement and two totals | “We approved five dollars. A crash after the first refund let a retry pay eight. A balance check would miss it.” |
| 20–65 s | Hosted Omega roles, Tirion and both edits | “Omega searches the retry histories. Tirion changes the refund identity and writes a regression test. Our verifier checks the result independently.” |
| 65–115 s | Full stop, shell prompt, resume, checkpoint and fresh batch | “We stopped the program. Omega restored the same checkpoint, kept both edits and ran the remaining checks.” |
| 115–150 s | Moth report, one log line, `npm run evidence` | “In a separate six-hour run, Omega checked 493 million simulated histories on 63d0407. That run checked an existing repair.” |
| 150–175 s | [Main gate](https://sonarcloud.io/dashboard?id=Ashwath-Raj_Rockerzz-Night-Shift&branch=main) and the private candidate verdict | “Main passed its gate. Any new edit still needs its own analysis and a human review.” |

Use only claims visible in your actual take. Trim waiting time transparently. Leave the interruption, command, ID and restart together in one continuous shot. This is a program stop. The laptop stays powered.
