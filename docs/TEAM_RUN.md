# ProofShift operator guide

> **23 December update.** The [six-hour run](../runs/qualification/qualification-GwFlah/README.md) completed on `63d0407`. See the [current report](../REPORT.md) and [recording guide](../docs/RECORDING.md). The original local workflow below is optional for recording. The hosted repair skips Ollama and AC setup.

Start from [GitHub main](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-). This is the current runbook for a teammate or their coding agent. You need no maintainer files, personal access tokens, Git write access or previous run IDs. All payments are simulated. A qualification uses real agents, time, AC, checkpoints and live service reads. **Setup cannot start qualification.**

## Copy this task to your agent

> Use the ProofShift repository on GitHub and follow docs/TEAM_RUN.md. Choose the route for this machine. Use a clean Ubuntu checkout, record the actual source SHA, and run installation, tests and the refund demo. Check the host and live tools. If authorized on this machine, run cold and warm smoke and the separate worker drill sequentially. Verify current main with qualify-check. Report any hold and preserve failed attempts. Start one foreground qualification only when the owner of this machine has requested the real six-hour run and every launch check passes. Never change source, weaken checks, answer prompts, restart a qualifying process, schedule retries, publish or submit. After exit, verify the exact ID, retain raw evidence locally, and return the reviewed summary and checksum list. Record what was tested and what remains pending.

The machine owner supplies the computer, OS installation privileges if needed, power and the window for the real run. Use the agent's persistent terminal or a local terminal that will remain open. A short-lived command runner that kills children when the task ends is unsuitable. Avoid parallel builds and other models. Use one active run on a host. Separate machines can use separate clones and IDs. Never combine intervals.

## 1. Open the Linux environment

The full workflow uses Linux process groups, filesystem locks and Bubblewrap namespaces. Supported setup targets are x86-64 and ARM64 Ubuntu 24.04. Native Windows and macOS can run the build and deterministic refund demo with Node 24. CI covers a subset on those hosts. Real WSL2 and Lima sessions need physical validation. A compatible Ubuntu host is the fallback for unsupported CPUs, insufficient resources, blocked virtualization, unavailable power sensors or unavailable sandbox support.

### Windows 11

In PowerShell check `wsl.exe --status` and `wsl.exe -l -v`. For a new installation use an administrator PowerShell for `wsl.exe --install -d Ubuntu-24.04`. Restart if prompted, create an ordinary Linux user and verify VERSION 2. Use an existing version 2 Ubuntu distribution if appropriate. Substitute its exact name throughout. Run `wsl.exe -d Ubuntu-24.04` in a normal PowerShell. Work inside Ubuntu under `$HOME`. A checkout on a Windows drive will fail. See [Microsoft installation](https://learn.microsoft.com/en-us/windows/wsl/install) and [filesystem guidance](https://learn.microsoft.com/en-us/windows/wsl/filesystems).

### Mac, including Apple Silicon, or other Linux distributions

Use a dedicated [Lima](https://lima-vm.io/docs/installation/) guest. On Mac with Homebrew run `brew install lima`. On Linux install Lima and a supported virtualization backend per the Lima guide. Check `limactl --version` and `limactl list`. In a **host** terminal run the following once. The host clone supplies only the power reader. The guest has its own filesystem and clone.

```bash
cd "$HOME"
git clone --branch main --single-branch https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-.git ProofShift-host
limactl start --name=proofshift --mount-none --cpus=4 --memory=12 --disk=50 template:ubuntu-24.04
limactl shell --workdir / proofshift
```

The [VM example](https://lima-vm.io/docs/reference/limactl_start/) requests 4 cores, 12 GiB RAM and 50 GiB guest disk. These are starting settings, not proven minimums. Leave room on the host. Use the native CPU architecture. For each additional Ubuntu terminal run `limactl shell --workdir / proofshift`. For a stopped existing instance use `limactl start proofshift`. Keep the instance and its disk after the run. The VM may use CPU inference. Measure both cold and warm performance.

### Native Linux

Use an ordinary, non-root account. Ubuntu 24.04 is the reference. On other distributions use the Lima route above if paths, libc, browser dependencies or user namespaces differ. Live runs require a readable mains supply under `/sys/class/power_supply`. A missing sensor is a hold. Do not manufacture an AC marker. The offline suite and demo do not need one.

## 2. Install and test inside Ubuntu

Run one block at a time and **stop at the first unexpected error**. Use a new directory. Leave any previous clone, local changes and logs untouched. The helper records the Git revision before executing commands and refuses a dirty checkout.

```bash
sudo apt-get update
sudo apt-get install -y git ca-certificates curl jq nano procps xz-utils zstd tar util-linux bubblewrap
cd "$HOME"
git clone --branch main --single-branch https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-.git ProofShift &&
cd "$HOME/ProofShift" &&
git switch --detach origin/main &&
git rev-parse HEAD 'HEAD^{tree}' origin/main &&
git status --porcelain
```

The first and third hashes must agree, and status must be empty. Record them. Do not pull, change dependencies or switch commits mid-run. In the same Ubuntu terminal run

```bash
cd "$HOME/ProofShift"
bash scripts/team.sh install &&
bash scripts/team.sh browser-deps &&
bash scripts/team.sh check &&
bash scripts/team.sh test &&
bash scripts/team.sh demo
```

`install` selects Linux Node 24.21.0 or downloads and verifies the matching official archive under `.proofshift/tools`, installs locked packages with scripts disabled and installs Chromium. `browser-deps` calls Playwright's Linux dependency installer and can request sudo. Use it during preparation only. Unchanged installs can be reused. If an install was interrupted, use a fresh clean directory and retain the failed log.

`test` runs the production build, refunds, night suite, adapters, Chromium and sponsor archive. Expect no failures or skips. `demo` shows a deliberately defective refund A at event 8 and both `correct` and `distinct` passing. Review the actual counts in `.proofshift/logs`. A demo earns zero qualification credit. For an offline-only demonstration you can stop here.

**Every new Ubuntu terminal that runs Node directly** needs these lines. They do not change the system PATH or any startup file.

```bash
cd "$HOME/ProofShift"
umask 077
export PATH="$PWD/.proofshift/tools/node/bin:$PWD/.proofshift/tools/ollama/bin:$PATH"
node -v
npm -v
```

## 3. Prepare live tools and AC

Check Windows or Mac host storage and memory as well as `df -h . /tmp` and `free -h` inside Ubuntu. The model alone was about 4.6 GB. Tools, archives, runtime context, Chromium and logs take additional space. Keep at least 8 GiB free on the evidence volume **after** installing and rehearsing. The engine admits qualifying runs at 7 GiB and preserves a 5 GiB floor. The helper keeps the higher team target. A passing disk check cannot establish memory headroom.

**Ubuntu terminal A** runs the model service. Use trusted downloads only. The helper verifies the architecture-specific [Node](https://nodejs.org/dist/v24.21.0/SHASUMS256.txt), [Tirion](https://github.com/tirioncode/tirion/releases/tag/v0.5.0.983) and [Ollama](https://github.com/ollama/ollama/releases/tag/v0.40.2) archives. Keep this terminal open. If a Linux loopback server already owns port 11434, verify it is the intended dedicated 0.40.2 server and skip `serve`. Never terminate another user's service.

```bash
cd "$HOME/ProofShift"
bash scripts/team.sh live-tools &&
bash scripts/team.sh serve
```

**Ubuntu terminal B** runs the remaining steps. Use the Node PATH block above. Run `bash scripts/team.sh model`. This downloads `gemma4:e2b-it-q4_K_M` only when absent, then checks digest `b37049369adfe3d2b653af0ab301a062ca5cbe96ace6aa0d3f2559ee9b563fc2`. A changed digest requires review. It cannot be substituted. Inspect `ollama ps`. Keep unrelated jobs off this host.

**Power** needs one of the following sources. Remain plugged in. Leave the lid open and prevent sleep, pending restarts and unattended approval prompts. A blocked OS policy is a hold. Do not disable sandbox, execution policy or security controls.

* **Windows** — In a second normal Windows PowerShell window run the block below. Keep it open. The bridge replaces one local marker every five seconds. Ubuntu detects its Linux path using Windows interoperability or prompts for the printed path. If the path is wrong, check the marker and edit only the ignored `.env.local` before rehearsal.
* **Mac or Linux with Lima** — In a second **host** terminal run `cd "$HOME/ProofShift-host"`. Check that `git rev-parse HEAD` matches the guest. On Mac use `caffeinate -i /bin/bash scripts/lima-power.sh proofshift`. On Linux use `bash scripts/lima-power.sh proofshift`. Keep it open. The script reads macOS `pmset -g batt` or Linux Mains and sends timestamped readings into the guest. The guest checks clock freshness and a single writer. Unknown power is offline.
* **Native Linux** — No bridge. The helper detects an online Mains supply automatically. For a machine with multiple inputs, check that the configured `PROOFSHIFT_AC_PATH` is the real connected supply. During the run the runner reads the kernel value directly.

```powershell
$Distro = 'Ubuntu-24.04'
$LinuxUser = (wsl.exe -d $Distro --exec whoami).Trim()
$Scripts = "\\wsl.localhost\$Distro\home\$LinuxUser\ProofShift\scripts"
$Marker = Join-Path $env:LOCALAPPDATA 'ProofShift\ac\online'
wsl.exe -d $Distro --exec wslpath -u $Marker
& "$Scripts\ac-bridge.ps1" -Path $Marker
```

In terminal B run

```bash
bash scripts/team.sh power &&
bash scripts/team.sh preflight
```

The power step adds the detected marker to the root `.env.local` if its path is missing. It preserves the other settings and verifies two readings. See the [configuration guide](CONFIGURATION.md) for all supported settings. Bridged readings must advance. The engine rejects missing, malformed or more than 30-second-old markers. Public GitHub and Sonar reads normally need no credentials. For rate limits wait for reset, or use your own authorized read access in the ignored mode-600 file with recording off. Never paste tokens into logs or chat. Use a clean shell because exported variables override the file. Check system clocks, network, power and real Bubblewrap support. Preflight performs no model inference.

## 4. Rehearse separately

Only on a quiet, stable machine, observe `vmstat 5` in another Ubuntu terminal, plus host memory, temperature, charging and disk. If the model is already resident, wait for a real cold start. Run the first smoke with no model loaded. After success check `ollama ps` and immediately run the second with the same model resident. Record both IDs, times, resources and completed rounds. Then run the worker-only drill. Each line creates a separate real run. Never launch them concurrently.

```bash
node --env-file-if-exists=.env.local engine/night.mjs smoke
node --env-file-if-exists=.env.local engine/night.mjs smoke
node --env-file-if-exists=.env.local engine/repair.mjs drill
```

Require `smoke-passed` twice. Inspect the new `.proofshift/repairs/repair-XXXXXX/events.jsonl`. Require real Tirion sessions without sandbox degradation or approval bypass, two accepted edits, worker termination, Omega resume, no repeated edit or inference, independent verification and new batch work. Verify a repair with `node --env-file-if-exists=.env.local engine/handover.mjs repair-XXXXXX` using the actual ID. A full supervisor restart is a different exercise in [the separate recovery procedure](FINAL_SUBMISSION_CHECKLIST.md#independent-recovery-under-load--p1-6). Never interrupt a qualification to film it.

Stop for disconnects, swapping under load, memory exhaustion, clock jumps, thermal throttling, another model, missing evidence or unavailable live services. Capture actual messages, preserve the failed ID and resolve the cause first. No fixed RAM or GPU size can guarantee a safe run.

## 5. Only the designated operator starts a qualification

Obtain the reviewed main SHA and match it against the fresh clone, current remote and passing main Sonar gate. A newer revision requires another validation. Confirm no prompts, sleep, other workloads or source changes will interrupt the full interval. Run the following in terminal B. **This checks readiness only.**

```bash
bash scripts/team.sh qualify-check
```

Once all conditions pass and the machine owner has requested a real run, start **one foreground process** in that same persistent terminal. Reserve at least seven hours. The runner completes a round after six hours plus one minute. Save the printed `qualification-XXXXXX` ID. Leave all terminals open. No human responses, process restarts, timers or automatic retries are allowed during the interval.

```bash
node --env-file-if-exists=.env.local engine/night.mjs qualify main
```

Wait for the original process to exit. A healthy process alone proves nothing. Keep its exit status and final line. The real records are in `runs/local/<ID>/`. An interrupted run cannot be resumed for qualification credit.

## 6. Verify, collect and return the result

In terminal B, keep the same clone, installation, power configuration and model service. After exit, enter the exact ID that was printed. This only reads evidence and creates a fresh, private output directory outside the repo.

```bash
read -rp 'Actual qualification ID: ' RUN
bash scripts/collect-run.sh verify "$RUN"
```

Verification takes a nonblocking lock, hashes every original file, asks the release verifier to replay the evidence and rechecks the current local release identity. It requires one fresh `window-complete` result, `qualified: true`, continuous work, timing, campaign receipts, opening and closing gates, and matching tool and source identity. It creates `verification.json`, a Moth report with references, original file checksums, a private backup and `SHA256SUMS`. It prints the output path and manifest digest. Review the timeline for gaps or intervention before giving credit.

**If the run failed**, keep every original. After all writers exit use `bash scripts/collect-run.sh preserve "$RUN"` for an explicitly unverified backup. If even the start record is missing, retain the whole original directory and terminal output separately. Never rewrite evidence. A new attempt must use a fresh ID.

**Send back privately after review** — the machine and OS details, Git SHA and tree, versions, test totals, smoke and repair IDs, preflight status, qualification ID, exact UTC times, duration, completed rounds, counts, gaps, failures, verification verdict and manifest digest. Include reviewed `verification.json`, `moth/report.md` and `moth/references.json` or the failure details. Keep the original archive, filenames and raw logs available to the owner for private inspection. Scrub local paths, model text and personal data before sharing any extract. Never commit raw evidence, `.env.local` or `.proofshift/`. The handover alone does not replace the timestamped work log. Do not publish or submit.

For local browsing after the run, in terminal B use `npm run preview -- --host 127.0.0.1`. Open the printed loopback URL, select the actual run and compare Moth rows to their source records. Example routes are fixtures. Shut down only your foreground preview, bridge and model service after recording the results. Keep the original guest and checkout intact.
