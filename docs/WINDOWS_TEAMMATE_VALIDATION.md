# Windows teammate acceptance record

**PENDING PHYSICAL VALIDATION** · No laptop result has been entered. Complete this privately on the teammate's actual machine. Keep only sanitized observations with the release. Mark unavailable stages pending and retain exit codes and failure messages without tokens.

Follow the [operator guide](TEAM_RUN.md) in order, including the SHA and live gate checks. Use an ordinary Windows PowerShell after installation.

```powershell
Get-CimInstance Win32_OperatingSystem | Select-Object Caption,Version,OSArchitecture
Get-CimInstance Win32_Processor | Select-Object Name,AddressWidth,VirtualizationFirmwareEnabled
Get-CimInstance Win32_ComputerSystem | Select-Object TotalPhysicalMemory
Get-PSDrive -PSProvider FileSystem
wsl.exe --status
wsl.exe --version
wsl.exe -l -v
wsl.exe -d Ubuntu-24.04
```

Inside the exact clean Ubuntu clone, run each command separately. Stop on unexpected failure. Use `echo $?` immediately for each exit status.

```bash
cd "$HOME/ProofShift"
export PATH="$PWD/.proofshift/tools/node/bin:$PWD/.proofshift/tools/ollama/bin:$PATH"
date -u
uname -srm
cat /etc/os-release
git rev-parse HEAD HEAD^{tree} origin/main
git status --porcelain
git --version
node -v
npm -v
free -h
df -h . /tmp
findmnt -T .
flock --version
bwrap --version
npx playwright --version
bash scripts/proofshift-wsl.sh check
bash scripts/proofshift-wsl.sh test
bash scripts/proofshift-wsl.sh demo
```

Complete live setup and the AC bridge in section 3 of the operator guide. Verify two successive AC updates and record the result. Only on stable power and with a healthy host, run the following. Keep a separate terminal open for `vmstat 5`. Use the actual returned IDs.

```bash
.proofshift/bin/tirion --version
ollama --version
ollama list
curl -fsS http://127.0.0.1:11434/api/tags | jq '.models[] | {name,digest,size}'
bash scripts/proofshift-wsl.sh preflight
node --env-file=.env.local engine/night.mjs smoke
node --env-file=.env.local engine/repair.mjs drill
read -rp 'Fresh drill ID: ' ID
node --env-file=.env.local engine/handover.mjs "$ID"
sha256sum .proofshift/repairs/"$ID"/{key.mjs,retry.test.json}
jq -c 'select(.event=="tirion.completed" or .event=="worker.exit" or .event=="omega.resume" or .event=="batch.completed") | {event,at,exit,code,signal,sandboxDegraded,checked}' ".proofshift/repairs/$ID/events.jsonl"
git diff --check HEAD
git status --porcelain
date -u
```

Check Workbench in the Windows browser using section 6. Record the separate supervisor restart under the [recovery procedure](FINAL_SUBMISSION_CHECKLIST.md). This checklist does not authorize an overnight run. Do not fill in a physical result from Linux CI.

| Field | Observed value, status and private evidence reference |
| --- | --- |
| Operator, UTC start and finish, timezone | |
| Exact SHA, tree, clean status, remote main | |
| CPU, architecture, virtualization and installed RAM | |
| Windows version, Windows free disk | |
| WSL version, distribution, WSL2, kernel, Ubuntu release | |
| Linux RAM, swap, filesystem and disk before/after | |
| Node, npm, Git, flock, Bubblewrap | |
| Chromium and Playwright, browser widths and themes | |
| Build, refund, night, adapter and archive counts and exits | |
| Offline demo duplicate and distinct control | |
| Tirion version, file digest and actual sandbox result | |
| Ollama, model tag, size, digest, optional acceleration | |
| Power bridge updates, interruption detection before launch | |
| Preflight result and exact main gate | |
| Cold and warm smoke IDs, durations and saved local results | |
| Qualification ID, UTC times, rounds, verification and manifest digest if run | |
| Worker drill ID, kill, resume, hash comparison, additional work | |
| Separate full restart, recovery ID and result | |
| Browser evidence and Moth rows compared to original files | |
| Latency, CPU, memory, swap, thermal and disk observations | |
| Unresolved issues, operator decision and timestamp | |
