#!/usr/bin/env bash
set -euo pipefail
umask 077
fail() { printf '%s\n' "$*" >&2; exit 1; }
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
root=$(pwd -P)
[[ $# == 1 ]] || fail 'Choose check, test, demo, preflight or qualify-check.'
case "$1" in
  check|test|demo|preflight|qualify-check) ;;
  *) fail 'Choose check, test, demo, preflight or qualify-check.' ;;
esac
case $(uname -sm) in
  'Linux x86_64') arch=x64 ;;
  'Linux aarch64') arch=arm64 ;;
  *) fail 'Use Linux x86-64 or ARM64. See docs/TEAM_RUN.md.' ;;
esac
for tool in node npm git flock findmnt realpath df; do
  command -v "$tool" >/dev/null || fail "Install $tool first. See docs/WINDOWS_WSL2_REPRODUCTION.md."
done
[[ $(node -p 'process.versions.node.split(".")[0]') == 24 ]] || fail 'Activate Linux Node 24.'
[[ $(node -p 'process.platform+"-"+process.arch') == "linux-$arch" ]] || fail 'Use the Linux Node installation.'
[[ -x /usr/bin/flock && -x /usr/bin/git ]] || fail 'Install Ubuntu git and util-linux.'
[[ $(git rev-parse --show-toplevel) == "$root" ]] || fail 'Run from an intact clone.'
for path in "$root" "$HOME" "${TMPDIR:-/tmp}" node_modules .proofshift runs runs/local .proofshift/repairs; do
  [[ ! -L "$path" ]] || fail 'Linked working directory. Use private Linux directories.'
  [[ -e "$path" ]] || continue
  [[ -d "$path" && -w "$path" ]] || fail 'Expected a writable Linux directory.'
  case "$(realpath "$path")" in /mnt/[a-z]|/mnt/[a-z]/*) fail 'Move the project, home and temporary files into Linux.' ;; esac
  case "$(findmnt -no FSTYPE -T "$path")" in 9p|drvfs|ntfs*|fuseblk|cifs) fail 'Use the Linux filesystem.' ;; esac
done
[[ -x node_modules/.bin/playwright && -x node_modules/.bin/tsc ]] || fail 'Run npm ci --ignore-scripts in a new clean clone.'
free_kib=$(df -Pk . | awk 'END{print $4}')
printf 'Linux %s · Node %s · npm %s · %s · free %s KiB\n' "$(uname -m)" "$(node -v)" "$(npm -v)" "$(git --version)" "$free_kib"
git rev-parse HEAD
/usr/bin/flock --nonblock . true || fail 'Linux flock unavailable or busy.'
case "$1" in
  check) node_modules/.bin/playwright --version; echo 'Tool check only. No live checks.' ;;
  test) npm test && npm run spike:verify ;;
  demo) echo 'Offline demo · deterministic synthetic refunds only'; npm run --silent demo:refunds ;;
  preflight|qualify-check)
    [[ -x /usr/bin/bwrap ]] || fail 'Install Ubuntu bubblewrap.'
    [[ "$free_kib" -ge 7340032 ]] || fail 'Allow at least 7 GiB free for launch preparation.'
    [[ "$free_kib" -ge 8388608 ]] || echo 'Below the team target of 8 GiB. Hold launch.' >&2
    node --env-file-if-exists=.env.local scripts/preflight.mjs "$1"
    ;;
esac
