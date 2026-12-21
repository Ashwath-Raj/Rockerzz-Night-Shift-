#!/usr/bin/env bash
# Guest end of the Lima bridge. Only an active host reader can supply fresh samples.
set -Eeuo pipefail
umask 077
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
folder=.proofshift/power
[[ ! -L .proofshift && ! -L $folder ]] || exit 1
mkdir -p "$folder"
exec 9<"$folder"
flock -n 9 || { echo 'Another power bridge is active.' >&2; exit 1; }
while read -r epoch online extra; do
  [[ $epoch =~ ^[1-9][0-9]{9}$ && $online =~ ^[01]$ && -z $extra ]] || exit 1
  now=$(date +%s)
  (( epoch > now - 10 && epoch < now + 10 )) || { echo 'Host clock or power sample is stale.' >&2; exit 1; }
  [[ ! -L $folder/online && ( ! -e $folder/online || -f $folder/online ) ]] || exit 1
  tmp=$(mktemp "$folder/ac.XXXXXXXX")
  printf '%s' "$online" >"$tmp"
  mv -T "$tmp" "$folder/online"
done
