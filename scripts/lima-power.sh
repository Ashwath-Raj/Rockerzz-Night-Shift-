#!/usr/bin/env bash
# Host side, compatible with the system Bash on macOS.
set -euo pipefail
export LC_ALL=C
fail() { printf '%s\n' "$*" >&2; exit 1; }
host_power() {
  case $(uname -s) in
    Darwin)
      local state
      state=$(/usr/bin/pmset -g batt)
      case ${state%%$'\n'*} in
        "Now drawing from 'AC Power'") echo 1 ;;
        *) echo 0 ;;
      esac ;;
    Linux)
      local sensor
      for sensor in /sys/class/power_supply/*; do
        if [[ -r $sensor/type && $(cat "$sensor/type") == Mains && -r $sensor/online && $(cat "$sensor/online") == 1 ]]; then
          echo 1
          return
        fi
      done
      echo 0 ;;
    *) fail 'Use a Mac or Linux host with a real AC sensor.' ;;
  esac
}
if [[ ${1:-} == inspect && $# == 1 ]]; then
  printf 'AC reading (0 includes unknown): %s\n' "$(host_power)"
  exit 0
fi
[[ $# == 1 && $1 =~ ^[a-zA-Z0-9][a-zA-Z0-9_-]*$ ]] || fail 'Usage: bash scripts/lima-power.sh VM_NAME'
command -v limactl >/dev/null || fail 'Install Lima and start the named instance first.'
[[ $(host_power) == 1 ]] || fail 'AC power is offline or unavailable.'
printf 'Sending real host power to %s. Keep this terminal open.\n' "$1"
while :; do
  printf '%s %s\n' "$(date +%s)" "$(host_power)"
  sleep 5
done | limactl shell --workdir / "$1" bash -c 'cd ~/ProofShift && exec bash scripts/receive-power.sh'
