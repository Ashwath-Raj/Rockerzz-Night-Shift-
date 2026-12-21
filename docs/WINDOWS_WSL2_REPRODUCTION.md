# ProofShift on Windows 11 through WSL2

**Physical acceptance pending.** Use an x86-64 Windows 11 laptop with hardware virtualization enabled, WSL2 and Ubuntu x86-64. The full runtime needs Linux. Native Windows CI covers a small portable subset. No Docker Desktop is needed.

| Goal | What must work |
| --- | --- |
| Offline refund demo | Git, Linux Node 24 and the locked packages. Deterministic simulated payments, no credentials or model |
| Full local tests | Above plus Linux file locks, symlinks, process signals, Chromium and its libraries. Use a disposable clean checkout for generated build files |
| Live smoke and repair | Above plus read access to GitHub and SonarQube Cloud, pinned Tirion, Bubblewrap, matching local Ollama model and adequate measured headroom. Smoke needs current AC telemetry |
| Qualification | Frozen, clean, reviewed source with exact live gates. Fresh AC continuously, stable clocks, network, model and power, sleep prevented, no prompts or operator responses. See the [release checklist](FINAL_SUBMISSION_CHECKLIST.md) |

The [release profile](../engine/release.mjs) admits qualification with at least **7 GiB** free and smoke with 5 GiB. The [monitor](../engine/night.mjs) requires **5 GiB** throughout. The wrapper uses 7 GiB for either live preflight. [PLAN](../PLAN.md) asks for at least **8 GiB after rehearsal**. These figures exclude space needed to install Ubuntu, npm, browsers, tools, archives and model weights. Check both Windows storage and Linux free space. There is no proven RAM, processor-speed or GPU minimum. The model alone occupied 4,587,156,505 bytes on the development host. Context and runtime memory are additional. Acceleration is optional. Measure cold and warm starts and sustained throughput before relying on CPU-only operation.

## 1. Check Windows and Ubuntu

In Task Manager → Performance → CPU check Virtualization. If disabled, follow the laptop maker's firmware guidance or contact the administrator. In Windows PowerShell run

```powershell
Get-CimInstance Win32_OperatingSystem | Select-Object Caption,Version,OSArchitecture
Get-CimInstance Win32_Processor | Select-Object Name,AddressWidth,VirtualizationFirmwareEnabled
Get-CimInstance Win32_ComputerSystem | Select-Object TotalPhysicalMemory
Get-PSDrive -PSProvider FileSystem
wsl.exe --status
wsl.exe --version
wsl.exe --list --verbose
```

If WSL or Ubuntu is missing, use the [Microsoft installation instructions](https://learn.microsoft.com/en-us/windows/wsl/install). In an **administrator** PowerShell only for installation, run `wsl.exe --install -d Ubuntu-24.04` on a fresh machine. Restart when requested. On an existing WSL installation use `wsl.exe --list --online` to check the exact available name. Reuse an appropriate Ubuntu version 2 instance or install a separate distribution. Leave existing distributions intact. Confirm the VERSION column shows 2 with `wsl.exe -l -v`. For WSL1, stop and consult [Microsoft's backup and conversion guidance](https://learn.microsoft.com/en-us/windows/wsl/basic-commands) with the laptop owner. Launch `wsl.exe -d Ubuntu-24.04` and create your own non-root account.

Inside Ubuntu, keep the repository, npm, temporary work, tools, weights and private evidence under Linux home or /tmp. Avoid /mnt/c and other Windows volumes for active work. Linux paths give the runner Linux flock, permissions, symlink and same-filesystem rename semantics. See [Microsoft's filesystem guidance](https://learn.microsoft.com/en-us/windows/wsl/filesystems). The Windows AC marker and optional read-only bundle transfer are exceptions.

```bash
uname -srm
cat /etc/os-release
dpkg --print-architecture
id -u
sudo apt-get update
sudo apt-get install -y git ca-certificates curl jq nano procps xz-utils zstd tar util-linux bubblewrap
cd "$HOME"
findmnt -T "$HOME"
df -h "$HOME" /tmp
free -h
git --version
flock --version
bwrap --version
```

Expect Linux, x86_64, amd64 and a nonzero user ID. Ubuntu 24.04 is the Linux CI target. Physical Ubuntu on WSL still requires the [acceptance record](WINDOWS_TEAMMATE_VALIDATION.md).

## 2. Pin the source before installing anything from the repository

Copy the 40-character **intended commit** from FINAL_SUBMISSION_READINESS.md through a trusted channel. The implementation branch is local. Cloning GitHub alone cannot retrieve an unpublished commit. For the local candidate, obtain the reviewed, source-only incremental `ProofShift.bundle` from the maintainer and place it in Windows Downloads. Never copy a working directory, .env.local, node_modules, .proofshift, user profiles, run archives or tokens. Use an empty destination. In Ubuntu run

```bash
cd "$HOME"
read -rp 'Expected full SHA: ' RELEASE
read -rp 'Windows account folder name: ' WINUSER
BUNDLE="/mnt/c/Users/$WINUSER/Downloads/ProofShift.bundle"
(
  set -eu
  [[ "$RELEASE" =~ ^[0-9a-f]{40}$ ]]
  test ! -e "$HOME/ProofShift"
  git clone https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-.git "$HOME/ProofShift"
  cd "$HOME/ProofShift"
  if ! git cat-file -e "$RELEASE^{commit}" 2>/dev/null; then
    git bundle verify "$BUNDLE"
    git fetch "$BUNDLE" refs/heads/codex/critical-fixes-20261221
    test "$(git rev-parse FETCH_HEAD)" = "$RELEASE"
  fi
  git switch --detach "$RELEASE"
  test "$(git rev-parse HEAD)" = "$RELEASE"
  test -z "$(git status --porcelain)"
  git rev-parse HEAD HEAD^{tree} origin/main
)
```

Stop on any error. When a published commit is selected later the bundle step is skipped if the clone already contains that commit. For subsequent sessions use `cd "$HOME/ProofShift"`, verify `git rev-parse HEAD` and `git status --short` against the intended SHA before proceeding. A read-only clone needs no author identity. For authorized development set only your own local Git user.name and user.email.

## 3. Install Node, locked packages and Chromium

Use a Linux Node 24 installation. The following example pins the [official Node 24.21.0 archive and checksum](https://nodejs.org/dist/v24.21.0/SHASUMS256.txt). It creates a new versioned directory. If already installed, verify that installation and skip extraction. Run each block only after the previous one succeeds.

```bash
cd "$HOME/ProofShift"
umask 077
mkdir -p "$HOME/.local/opt"
(
  set -eu
  cd "$(mktemp -d)"
  archive=node-v24.21.0-linux-x64.tar.xz
  curl -fLSsO "https://nodejs.org/dist/v24.21.0/$archive"
  echo "fd8e59d5a511510f6a298afb548f18c7d2b1be404d8b4a27d94fbe49f56cb2d6  $archive" | sha256sum -c -
  mkdir "$HOME/.local/opt/node24"
  tar -xJf "$archive" --strip-components=1 -C "$HOME/.local/opt/node24"
)
export PATH="$HOME/.local/opt/node24/bin:$PATH"
node -p '[process.version,process.platform,process.arch]'
npm -v
command -v node npm
npm ci --ignore-scripts
npx playwright install --with-deps chromium
bash scripts/proofshift-wsl.sh check
bash scripts/proofshift-wsl.sh test
bash scripts/proofshift-wsl.sh demo
git diff --check HEAD
git status --short
```

Expect Node 24, linux and x64. The browser dependency step may request Ubuntu sudo. Run npm ci only in the new clone because it replaces node_modules. The helper's test mode runs `npm test` and `npm run spike:verify`. Check build, refunds, night, Sonar adapter, directory, divergence, both themes and all four sizes. Demo prints a seeded duplicate and the repaired and distinct controls. No sponsor credit follows from this run.

For later login shells, add the export PATH line once to your own Ubuntu login profile (normally ~/.profile). If using another profile, verify `bash --login -c 'node -v'`. In normal Windows PowerShell the optional launcher runs a named distribution without changing any defaults. Substitute the actual Linux login and distro. Use the Ubuntu commands directly if Windows policy disallows local scripts. Leave that policy in place.

```powershell
$Distro = 'Ubuntu-24.04'
$LinuxUser = (wsl.exe -d $Distro --exec whoami).Trim()
$Project = "/home/$LinuxUser/ProofShift"
$Scripts = "\\wsl.localhost\$Distro\home\$LinuxUser\ProofShift\scripts"
& "$Scripts\ProofShift.ps1" -Distro $Distro -Project $Project -Mode check
& "$Scripts\ProofShift.ps1" -Distro $Distro -Project $Project -Mode demo
```

## 4. Install the optional live stack

Only use authorized downloads. Check vendor releases and hashes before extraction. The pinned [Tirion CLI release](https://github.com/tirioncode/tirion/releases/tag/v0.5.0.983) and [Ollama release](https://github.com/ollama/ollama/releases/tag/v0.40.2) below are Linux x86-64. See [Tirion setup](https://www.tirioncode.com/reference/getting-started/install/) and [Ollama on Linux](https://docs.ollama.com/linux). Use a fresh install location and stop on a mismatch. Skip a tool already installed and verified.

```bash
cd "$HOME/ProofShift"
umask 077
(
  set -eu
  cd "$(mktemp -d)"
  curl -fLSs -o cli.tgz https://github.com/tirioncode/tirion/releases/download/v0.5.0.983/tirion-x86_64-unknown-linux-musl.tar.gz
  echo '1f6485f557e6669a2d766d57c0500490cc8fe2ecbd40a606ba7b7773d5b0529e  cli.tgz' | sha256sum -c -
  mkdir unpack
  tar -xzf cli.tgz -C unpack
  bin=$(find unpack -type f -exec sha256sum {} + | awk '$1=="22a1619cc370d24c17693130c14bf692a53ee1a862beb4b0b7d73aa11a35b919"{print $2}')
  echo "22a1619cc370d24c17693130c14bf692a53ee1a862beb4b0b7d73aa11a35b919  $bin" | sha256sum -c -
  mkdir -p "$HOME/ProofShift/.proofshift/bin"
  test ! -e "$HOME/ProofShift/.proofshift/bin/tirion"
  install -m 700 "$bin" "$HOME/ProofShift/.proofshift/bin/tirion"
)
.proofshift/bin/tirion --version
(
  set -eu
  cd "$(mktemp -d)"
  curl -fLSs -o ollama.tar.zst https://github.com/ollama/ollama/releases/download/v0.40.2/ollama-linux-amd64.tar.zst
  echo '726bee78706c281b0eeef00746efe51a044d71c592c3f0b195820707f31fdf04  ollama.tar.zst' | sha256sum -c -
  mkdir "$HOME/.local/opt/ollama-0.40.2"
  tar --zstd -xf ollama.tar.zst -C "$HOME/.local/opt/ollama-0.40.2"
)
export PATH="$HOME/.local/opt/ollama-0.40.2/bin:$PATH"
ollama --version
OLLAMA_HOST=127.0.0.1:11434 ollama serve
```

Expect Tirion 0.5.0.983. Use your own vendor account if required. Keep Ollama in this terminal, or verify an existing Linux service before starting another. In a second Ubuntu shell run

```bash
cd "$HOME/ProofShift"
export PATH="$HOME/.local/opt/node24/bin:$HOME/.local/opt/ollama-0.40.2/bin:$PATH"
ollama pull gemma4:e2b-it-q4_K_M
ollama list
curl -fsS http://127.0.0.1:11434/api/tags | jq -e '.models[] | select(.name=="gemma4:e2b-it-q4_K_M") | {name,digest,size}'
node --input-type=module -e "import {checkCandidate} from './sponsors/tirion.mjs'; console.log(checkCandidate('sponsors/divergence.mjs'))"
```

Compare the digest with `b37049369adfe3d2b653af0ab301a062ca5cbe96ace6aa0d3f2559ee9b563fc2`. A different digest needs a new baseline and rehearsal. Keep weights on Linux. The last command checks the real Bubblewrap isolation path with five local checks. Tirion's own sandbox must also report `sandboxDegraded: false` with no automatic approvals on the actual edit. A binary version alone cannot prove that. Hold if user namespaces or /usr/lib64 are unavailable. Never disable security controls to pass.

## 5. Private configuration and AC telemetry

Make a private file once in the clean clone. Never paste tokens into the terminal, chat, logs or video.

```bash
cd "$HOME/ProofShift"
umask 077
cp -n .env.example .env.local
chmod 600 .env.local
git check-ignore .env.local
nano .env.local
```

Keep TIRION_BIN pointing to the verified file. SPIKE_MODEL only controls the original spike. The overnight agent model is pinned separately. GITHUB_TOKEN and SONAR_TOKEN are optional for public endpoints. Use only your own authorized read access when needed, including GitHub repository metadata, checks and PR reads and Sonar project Browse access. Use a private editor with recording off. Node commands below explicitly load this file. Existing exported variables take precedence, so use a clean shell. Never source an unreviewed env file.

In a second Windows PowerShell window define the same `$Distro`, `$LinuxUser` and `$Scripts` as in step 3. Keep the laptop on AC. Start the single existing bridge on a private **local NTFS** path. The first line printed is the corresponding Linux path.

```powershell
$Marker = Join-Path $env:LOCALAPPDATA 'ProofShift\ac\online'
wsl.exe -d $Distro --exec wslpath -u $Marker
& "$Scripts\ac-bridge.ps1" -Path $Marker
```

Keep it running. Add `PROOFSHIFT_AC_PATH="/mnt/c/Users/YOUR_ACCOUNT/AppData/Local/ProofShift/ac/online"` to .env.local using the actual printed path. If your Windows profile is elsewhere, use its actual mount. The marker is replaced every five seconds. Unknown or offline power gives 0. An absent, malformed or more than 30 seconds out-of-date marker stops admission. Verify the path and updated modification times twice without forging the marker.

```bash
node --env-file=.env.local --input-type=module -e "import {acOnline} from './engine/night.mjs'; import {statSync} from 'node:fs'; const p=process.env.PROOFSHIFT_AC_PATH; console.log(acOnline(p),statSync(p).mtime.toISOString())"
sleep 6
node --env-file=.env.local --input-type=module -e "import {acOnline} from './engine/night.mjs'; import {statSync} from 'node:fs'; const p=process.env.PROOFSHIFT_AC_PATH; console.log(acOnline(p),statSync(p).mtime.toISOString())"
bash scripts/proofshift-wsl.sh preflight
```

The last check inspects the model tag, source, dependencies, Tirion version, sandbox fixture, free space, power, deterministic verifier and live main. It never launches agents or certifies a PR. Recheck `git ls-remote origin refs/heads/main` against `git rev-parse origin/main`. If stale, pause and review the new revision in a fresh checkout. Do not silently retarget a run.

## 6. Live rehearsal, judge view and recovery

On a quiet stable host, run one command at a time. Log the actual returned IDs in your private acceptance record. These use local inference and live quality reads. The payment system remains simulated. Run only on the intended source and approved machine. Never run the drill against an existing run.

```bash
node --env-file=.env.local engine/night.mjs smoke
node --env-file=.env.local engine/repair.mjs drill
read -rp 'New repair ID: ' ID
node --env-file=.env.local engine/handover.mjs "$ID"
node --env-file=.env.local engine/review.mjs "$ID"
```

Review exit 2 means held. A missing candidate, human approval or merge cannot be credited. For a genuine existing PR in the exact clean candidate checkout use `node --env-file=.env.local engine/review.mjs "$ID" "$PR"` with the actual PR number. A valid local repair alone does not establish that the candidate bytes exist on GitHub.

Inspect IDs, timestamps, release, tool versions, sessions, work, holds and recorded hashes locally. Use `sha256sum .proofshift/repairs/"$ID"/{key.mjs,retry.test.json}` and compare the receipts, events and verified hashes. Verify no repeated edits after the worker death. For a private export give a new folder, for example `node --env-file=.env.local engine/handover.mjs "$ID" --export "$HOME/handover-$ID"`. Review the cited lines before sharing. This summary alone is insufficient as the required log.

After building, run `node --env-file=.env.local node_modules/vite/bin/vite.js preview --host 127.0.0.1`. Open the printed loopback URL in Windows. See [WSL networking](https://learn.microsoft.com/en-us/windows/wsl/networking) if it fails. Run evidence is the default. Pick the ID and open Moth. Check the revision, timestamp, source references and unresolved rows against files. Refresh after a change. A clean clone starts empty. Fixture routes are excluded from live proof. Keep preview local and never expose private state through a tunnel or LAN binding.

For an ordinary live repair use `node --env-file=.env.local engine/repair.mjs start`. An operator can permanently hold it with `node engine/repair.mjs stop "$ID"`. For an interrupted, open, unstopped repair with the same origin, after all workers exit, use `node --env-file=.env.local engine/repair.mjs resume "$ID"`. For an interrupted campaign use `node --env-file=.env.local engine/night.mjs resume "$RUN"` with its actual smoke or qualification ID. Recovery never adds time to qualification. Preserve mismatches and unresolved intents. Never delete a stop file or duplicate an accepted edit to obtain a pass.

Only after the [release conditions and separate recovery procedure](FINAL_SUBMISSION_CHECKLIST.md) are met, check `bash scripts/proofshift-wsl.sh qualify-check` and use the documented qualification command. Offline tests, preflight and smoke cannot replace this.

## Troubleshooting and shutdown

- Missing package or Linux PATH error. Check `type -a node npm git` and the login profile. Install Linux tools inside Ubuntu. Use the new clone on ext4. Keep Linux npm modules separate from Windows.
- Missing Chromium libraries. Rerun `npx playwright install --with-deps chromium` in the clean Ubuntu setup. Avoid an unrelated CHROME_BIN override.
- Offline sponsor service, access error or mismatched SHA. Check live public pages, project access, token expiry and rate limits. Never evaluate cached results as fresh.
- Connection loss, idle model, slow generation, swap pressure or WSL suspension. Inspect `ollama ps`, `free -h`, `vmstat 5` and `df -h .`. Stop the rehearsal safely and use a quieter host or more resources. No measured sustained inference guarantee exists.
- Failed lock, sandbox, linked path or stale power. Check processes and folder ownership, marker updates and whether Ubuntu supports unprivileged Bubblewrap. Wait for the previous owner. Keep all evidence. Never bypass these checks.
- Finish runs and save summaries first. Stop preview, the Windows bridge and a foreground ollama serve with Ctrl+C in their respective terminals. Exit the Ubuntu shell. Avoid shutting down WSL or Windows while another run or application is active. Confirm the private files remain on Linux before any planned restart.
