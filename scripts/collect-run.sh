#!/usr/bin/env bash
# Read one stopped run. Never resumes a process or changes its evidence.
set -Eeuo pipefail
umask 077
export LC_ALL=C
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
export PATH="$PWD/.proofshift/tools/node/bin:$PATH"
fail() { printf 'HOLD: %s\n' "$*" >&2; exit 1; }
[[ $# == 2 && ( $1 == verify || $1 == preserve ) && $2 =~ ^qualification-[a-zA-Z0-9]{6}$ ]] ||
  fail 'Usage: bash scripts/collect-run.sh verify|preserve qualification-XXXXXX'
id=$2
dir=runs/local/$id
for path in runs runs/local "$dir"; do
  [[ -d $path && ! -L $path ]] || fail 'Missing or linked evidence directory.'
done
exec 9<runs/local
flock -n 9 || fail 'Another run is active. Wait for the process to exit.'
bad=$(find "$dir" ! -type d ! \( -type f -links 1 \) -print -quit)
[[ -z $bad ]] || fail 'Refused a link, special file or shared file.'
[[ -s $dir/start.json ]] || fail 'No start record. Retain the original directory for inspection.'
out=$(mktemp -d "$HOME/ProofShift-$id.XXXXXXXX")
echo "Private output: $out"
inventory() {
  (cd "$dir"; find . -type f -print0 | sort -z | xargs -0 -r sha256sum)
}
# Hash the untouched original first. Re-enumerate to detect additions as well.
inventory > "$out/files.sha256"
(cd "$dir"; sha256sum --quiet -c "$out/files.sha256")
if [[ $1 == verify ]]; then
  status=$(git status --porcelain --untracked-files=all)
  [[ -z $status ]] || fail 'Reopen the exact clean checkout before verification.'
  node --env-file-if-exists=.env.local --input-type=module - "$id" <<'JS' | tee "$out/verification.json"
import { readRun } from './engine/projection.mjs'
import { assertRelease, buildRelease } from './engine/release.mjs'
import { reader } from './engine/files.mjs'
import assert from 'node:assert/strict'
const id = process.argv[2]
const run = readRun(id)
assert.equal(run?.kind,'qualification')
assert.equal(run.integrity,'verified','Run did not reconcile. Keep it and use preserve.')
const raw = reader('runs/local/'+id)
const live = await buildRelease({kind:'main'})
assertRelease(raw.read('release.json'),live,raw.read('start.json'),id)
console.log(JSON.stringify({id,integrity:run.integrity,start:run.start,result:run.result,gates:run.gates},null,2))
JS
  node --env-file-if-exists=.env.local engine/handover.mjs "$id" --export "$out/moth" > "$out/handover.md"
else
  printf 'UNVERIFIED. Private archive only. Zero qualification credit.\n' | tee "$out/UNVERIFIED.txt"
fi
tar -czf "$out/original.tar.gz" "$dir"
tar --compare -zf "$out/original.tar.gz"
inventory | cmp - "$out/files.sha256"
(cd "$out"
  files=(files.sha256 original.tar.gz)
  if [[ $1 == verify ]]; then
    files+=(verification.json handover.md moth/report.md moth/references.json)
  else
    files+=(UNVERIFIED.txt)
  fi
  sha256sum "${files[@]}" > SHA256SUMS
  sha256sum --quiet -c SHA256SUMS
  sha256sum SHA256SUMS)
echo "Private copy complete. Keep $dir intact. Never upload raw archives or credentials."
