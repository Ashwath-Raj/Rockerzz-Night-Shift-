#!/usr/bin/env bash
# Run each stage explicitly. This helper has no job scheduler or qualification launch.
set -Eeuo pipefail
umask 077
export LC_ALL=C
fail() { printf 'HOLD: %s\n' "$*" >&2; exit 1; }
trap 'printf "HOLD: failed at team.sh line %s. Keep all output and evidence.\n" "$LINENO" >&2' ERR
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
model=gemma4:e2b-it-q4_K_M
model_sha=b37049369adfe3d2b653af0ab301a062ca5cbe96ace6aa0d3f2559ee9b563fc2
case $(uname -sm) in
  'Linux x86_64')
    arch=x64; cpu=x86_64; ollama_arch=amd64
    node_hash=fd8e59d5a511510f6a298afb548f18c7d2b1be404d8b4a27d94fbe49f56cb2d6
    cli_hash=1f6485f557e6669a2d766d57c0500490cc8fe2ecbd40a606ba7b7773d5b0529e
    tirion_sha=22a1619cc370d24c17693130c14bf692a53ee1a862beb4b0b7d73aa11a35b919
    ollama_hash=726bee78706c281b0eeef00746efe51a044d71c592c3f0b195820707f31fdf04 ;;
  'Linux aarch64')
    arch=arm64; cpu=aarch64; ollama_arch=arm64
    node_hash=6ad1325edbdb5649c379b75a237147a666c95d4f9ae8d340fef2d1575d289ad2
    cli_hash=f21626ffb45c73e66572b023f57e4dde1ec791d1b0b099438205981abc6ec836
    tirion_sha=1efa87a1cd44413fa2deab7774325439c40a9cdd2879ac96a56986d5e9706d90
    ollama_hash=92b3ef3d5e10f5849273bfa1345000f2a8ce8bc834e95061ff5b9df5d08e3c3f ;;
  *) fail 'Use Linux x86-64 or ARM64. See docs/TEAM_RUN.md for Windows and Mac.' ;;
esac
base="$PWD/.proofshift"
tools="$base/tools"
export PATH="$tools/node/bin:$tools/ollama/bin:$PATH"
export OLLAMA_HOST=127.0.0.1:11434
usage='Usage: bash scripts/team.sh install|browser-deps|check|test|demo|tirion|live-tools|serve|model|power|preflight|qualify-check'
[[ $# == 1 ]] || fail "$usage"
case $1 in
  install|browser-deps|check|test|demo|tirion|live-tools|serve|model|power|preflight|qualify-check) ;;
  *) fail "$usage" ;;
esac
[[ $EUID -ne 0 ]] || fail 'Run as an ordinary Linux user.'
for name in git curl jq sha256sum tar findmnt flock; do command -v "$name" >/dev/null || fail "Install $name first."; done
for dir in "$PWD" "$HOME" "${TMPDIR:-/tmp}"; do
  [[ $(realpath "$dir") != /mnt/* ]] || fail 'Use the Linux filesystem.'
  case $(findmnt -n -o FSTYPE -T "$dir") in 9p|drvfs|ntfs*|fuseblk|cifs) fail 'Use the Linux filesystem.' ;; esac
done
for path in "$base" "$tools" "$base/logs" "$tools/node" "$tools/ollama" "$base/bin"; do
  [[ ! -L $path && ( ! -e $path || ( -d $path && -O $path ) ) ]] || fail 'Refusing linked or foreign paths.'
done
verify_tree() {
  local status
  status=$(git status --porcelain --untracked-files=all)
  [[ -z $status ]] || fail 'Use a clean clone. Keep all existing work.'
  git rev-parse HEAD 'HEAD^{tree}'
}
verify_tree
mkdir -p "$tools" "$base/logs"
check_hash() { printf '%s  %s\n' "$1" "$2" | sha256sum --quiet --check -; }
download() {
  curl --proto '=https' --proto-redir '=https' --retry 3 -fLSs -o "$2" "$1"
  check_hash "$3" "$2"
}
node_ok() { command -v node >/dev/null && [[ $(node -p 'process.version+" "+process.platform+" "+process.arch') == "v24.21.0 linux $arch" ]] && command -v npm >/dev/null; }
if [[ $1 == install ]] && ! node_ok; then
  [[ ! -e $tools/node && ! -L $tools/node ]] || fail 'Inspect the existing Node installation.'
  tmp=$(mktemp -d "$tools/node.XXXXXXXX")
  download "https://nodejs.org/dist/v24.21.0/node-v24.21.0-linux-$arch.tar.xz" "$tmp/node.tar.xz" "$node_hash"
  mkdir "$tmp/node"
  tar -xJf "$tmp/node.tar.xz" --strip-components=1 -C "$tmp/node"
  mv -T "$tmp/node" "$tools/node"
  hash -r
fi
node_ok || fail 'Run install with Linux Node 24.21.0 or let it install the pinned distribution.'
check_server() {
  [[ $(curl --noproxy '*' -fsS --max-time 8 http://127.0.0.1:11434/api/version | jq -r .version) == 0.40.2 ]] || fail 'Expected Ollama 0.40.2 on Linux loopback.'
}
check_model() {
  check_server
  curl --noproxy '*' -fsS --max-time 10 http://127.0.0.1:11434/api/tags |
    jq -e --arg n "$model" --arg d "$model_sha" '[.models[] | select(.name==$n)] | length==1 and .[0].digest==$d' >/dev/null || fail 'Model missing or digest changed.'
  printf 'Model digest matches %s\n' "$model_sha"
}
setup_live() {
  local tmp binary
  tmp=$(mktemp -d "$tools/live.XXXXXXXX")
  binary=.proofshift/bin/tirion
  [[ ! -L .proofshift && ! -L .proofshift/bin && ! -L $binary ]] || fail 'Refusing linked tool paths.'
  if [[ ! -e $binary ]]; then
    download "https://github.com/tirioncode/tirion/releases/download/v0.5.0.983/tirion-$cpu-unknown-linux-musl.tar.gz" "$tmp/cli.tgz" "$cli_hash"
    mkdir "$tmp/cli"
    tar -xzf "$tmp/cli.tgz" -C "$tmp/cli"
    mapfile -d '' candidates < <(find "$tmp/cli" -type f -print0)
    for candidate in "${candidates[@]}"; do
      if check_hash "$tirion_sha" "$candidate" >/dev/null 2>&1; then
        mkdir -p .proofshift/bin
        install -m 700 "$candidate" "$binary"
        break
      fi
    done
  fi
  check_hash "$tirion_sha" "$binary"
  "$binary" --version
  if [[ $1 == tirion ]]; then return 0; fi
  [[ ! -L $tools/ollama ]] || fail 'Refusing a linked Ollama installation.'
  if [[ ! -e $tools/ollama ]]; then
    download "https://github.com/ollama/ollama/releases/download/v0.40.2/ollama-linux-$ollama_arch.tar.zst" "$tmp/ollama.tar.zst" "$ollama_hash"
    mkdir "$tmp/ollama"
    tar --zstd -xf "$tmp/ollama.tar.zst" -C "$tmp/ollama"
    mv -T "$tmp/ollama" "$tools/ollama"
  fi
  [[ -x $tools/ollama/bin/ollama ]] || fail 'Missing Linux Ollama executable.'
  echo 'Verified downloads retained in the private tools directory. Start serve in a dedicated Ubuntu terminal.'
}
power_path() {
  local marker sensor
  if grep -qi microsoft /proc/sys/kernel/osrelease; then
    if command -v powershell.exe >/dev/null && command -v wslpath >/dev/null; then
      local appdata
      appdata=$(powershell.exe -NoProfile -NonInteractive -Command '[Environment]::GetFolderPath("LocalApplicationData")' | tr -d '\r') || fail 'Check Windows interoperability.'
      marker="$(wslpath -u "$appdata")/ProofShift/ac/online"
    else
      read -r -p 'Paste the Linux /mnt/.../online path printed by Windows: ' marker
    fi
    [[ $marker =~ ^/mnt/[a-z]/.+/online$ ]] || fail 'Invalid Windows bridge path.'
  elif [[ -f $base/power/online ]]; then
    marker=$base/power/online
  else
    marker=''
    for sensor in /sys/class/power_supply/*; do
      if [[ -r $sensor/type && $(cat "$sensor/type") == Mains && -r $sensor/online && $(cat "$sensor/online") == 1 ]]; then
        marker=$sensor/online
        break
      fi
    done
  fi
  [[ -f $marker && $marker != *'"'* && $marker != *\\* && $marker != *$'\n'* && $marker != *$'\r'* ]] ||
    fail 'No real AC supply or host bridge detected. See docs/TEAM_RUN.md.'
  printf '%s' "$marker"
}
check_power() {
  [[ -f .env.local && ! -L .env.local && -O .env.local && $(stat -c '%a' .env.local) == 600 ]] || fail 'Use the power step first. Keep .env.local private.'
  node --env-file=.env.local --input-type=module - <<'JS'
import {statSync} from 'node:fs'
import {acOnline} from './engine/night.mjs'
import {setTimeout as wait} from 'node:timers/promises'
const path=process.env.PROOFSHIFT_AC_PATH
const native = /^\/sys\/class\/power_supply\/[^/]+\/online$/.test(path)
const bridge = /^\/mnt\/[a-z]\/.+\/online$/.test(path) || path===process.cwd()+'/.proofshift/power/online'
if(!(native||bridge) || (process.env.TIRION_BIN || '.proofshift/bin/tirion')!=='.proofshift/bin/tirion') throw Error('Check AC and Tirion paths')
let last=0
for(let n=0;n<2;n++){
  if(n)await wait(6500)
  const now=statSync(path)
  if(!acOnline(path)||(!native && now.mtimeMs<=last))throw Error('Missing, stale or offline power. Keep the Windows bridge running.')
  console.log(native?'AC online':'Live AC update',native?new Date().toISOString():now.mtime.toISOString())
  last=now.mtimeMs
}
JS
}
case "$1" in
  install)
    [[ ! -L node_modules ]] || fail 'Refusing a linked installation.'
    if [[ ! -e node_modules ]]; then
      npm ci --ignore-scripts
    else
      printf 'Reusing this installation. No existing modules replaced.\n'
      npm ls --depth=0
    fi
    node_modules/.bin/playwright install chromium
    bash scripts/proofshift-wsl.sh check
    verify_tree
    ;;
  browser-deps) node_modules/.bin/playwright install-deps chromium ;;
  check|test|demo)
    log=$(mktemp "$base/logs/$1-XXXXXXXX.log")
    echo "Private output: $log"
    bash scripts/proofshift-wsl.sh "$1" 2>&1 | tee "$log"
    verify_tree
    ;;
  tirion|live-tools) setup_live "$1" ;;
  serve) exec "$tools/ollama/bin/ollama" serve ;;
  model)
    check_server
    count=$(curl --noproxy '*' -fsS --max-time 10 http://127.0.0.1:11434/api/tags |
      jq -er --arg n "$model" '[.models[] | select(.name==$n)] | length')
    if [[ $count == 0 ]]; then
      "$tools/ollama/bin/ollama" pull "$model"
    fi
    check_model
    ;;
  power)
    if [[ ! -e .env.local && ! -L .env.local ]] ||
       [[ -f .env.local && ! -L .env.local && -O .env.local && $(stat -c '%a' .env.local) == 600 &&
          $(node --env-file=.env.local -p 'Boolean(process.env.PROOFSHIFT_AC_PATH)') == false ]]; then
      marker=$(power_path)
      flock --exclusive "$base/power-config.lock" node scripts/configure-power.mjs "$marker"
    fi
    check_power
    ;;
  preflight|qualify-check)
    check_hash "$tirion_sha" .proofshift/bin/tirion
    check_power
    check_model
    revision=$(git rev-parse HEAD)
    [[ $(git rev-parse origin/main) == "$revision" ]] || fail 'Clone the current main branch.'
    [[ $(git ls-remote origin refs/heads/main | cut -f1) == "$revision" ]] || fail 'Remote main moved. Retain this release.'
    [[ $(df -Pk . | awk 'END{print $4}') -ge 8388608 ]] || fail 'Leave the team target of 8 GiB free.'
    free -h
    df -h .
    log=$(mktemp "$base/logs/$1-XXXXXXXX.log")
    echo "Private output: $log"
    bash scripts/proofshift-wsl.sh "$1" 2>&1 | tee "$log"
    echo 'No job started. Review the Windows and Ubuntu measurements before any manual run.'
    ;;
esac
