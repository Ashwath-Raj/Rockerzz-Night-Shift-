# Mirrors Windows mains-power state into a file for a runner inside WSL, which
# cannot see the laptop's power supply. Set PROOFSHIFT_AC_PATH in WSL to the
# same file (default: /mnt/d/ProofShift/ac/online). Stop with Ctrl-C.
param([string]$Path = 'D:\ProofShift\ac\online')
Add-Type -AssemblyName System.Windows.Forms
New-Item -ItemType Directory -Force (Split-Path $Path) | Out-Null
while ($true) {
  $online = [System.Windows.Forms.SystemInformation]::PowerStatus.PowerLineStatus -eq 'Online'
  $temp = "$Path.tmp"
  Set-Content -NoNewline -Encoding ascii -Path $temp -Value ([int]$online)
  Move-Item -Force $temp $Path
  Start-Sleep -Seconds 5
}
