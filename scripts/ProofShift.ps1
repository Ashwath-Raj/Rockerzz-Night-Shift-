# Invoke only an explicitly selected WSL2 Ubuntu clone. No installation or setting changes.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidatePattern('^Ubuntu(?:-[A-Za-z0-9.-]+)?$')][string]$Distro,
    [Parameter(Mandatory)][ValidatePattern('^/home/[^/]+/.+')][string]$Project,
    [ValidateSet('check','test','demo','preflight','qualify-check')][string]$Mode = 'check'
)
$ErrorActionPreference = 'Stop'
if (-not (Get-Command wsl.exe -CommandType Application -ErrorAction SilentlyContinue)) {
    throw 'WSL is missing. Follow docs/WINDOWS_WSL2_REPRODUCTION.md first.'
}
if ($Project -match '["\\\r\n]|(^|/)\.\.(/|$)') { throw 'Enter a Linux path under /home without traversal.' }
$listing = @(wsl.exe --list --verbose)
if ($LASTEXITCODE -ne 0) { throw 'Check wsl.exe --status and install Ubuntu on WSL2.' }
$rows = ($listing -join "`n").Replace([string][char]0, '')
$match = '(?im)^\s*\*?\s*' + [regex]::Escape($Distro) + '\s+.+?\s+2\s*$'
if ($rows -notmatch $match) { throw 'Check wsl.exe -l -v. Select the exact installed Ubuntu distribution running version 2.' }
$scriptPath = $Project.TrimEnd('/') + '/scripts/proofshift-wsl.sh'
wsl.exe --distribution $Distro --exec bash --login -- $scriptPath $Mode
if ($LASTEXITCODE -ne 0) { throw 'ProofShift failed. Check the Linux path, Node 24 login PATH and messages above.' }
