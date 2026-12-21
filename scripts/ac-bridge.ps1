# This is the only Windows file shared with the Linux runner. Use a new,
# private directory per session and keep this process open until the run ends.
param([string]$Path = 'D:\ProofShift\ac\online')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
if (-not [IO.Path]::IsPathRooted($Path) -or [IO.Path]::GetFileName($Path) -ne 'online') {
    throw 'Choose an absolute Windows path ending in online.'
}
$folder = [IO.Path]::GetDirectoryName($Path)
[IO.Directory]::CreateDirectory($folder) | Out-Null
$lease = [IO.File]::Open("$Path.lock",'OpenOrCreate','ReadWrite','None')
try {
    if ([IO.File]::Exists($Path)) {
        $item = Get-Item -LiteralPath $Path -Force
        if (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $item.Length -ne 1 -or
            [IO.File]::ReadAllText($Path) -notmatch '^[01]$') {
            throw 'Refusing to overwrite a file other than an AC marker. Choose a fresh folder.'
        }
    }
    while ($true) {
        $online = [System.Windows.Forms.SystemInformation]::PowerStatus.PowerLineStatus -eq 'Online'
        $temp = Join-Path $folder ([IO.Path]::GetRandomFileName())
        [IO.File]::WriteAllText($temp, [string][int]$online, [Text.Encoding]::ASCII)
        if ([IO.File]::Exists($Path)) {
            [IO.File]::Replace($temp, $Path, [System.Management.Automation.Language.NullString]::Value)
        } else {
            [IO.File]::Move($temp, $Path)
        }
        Start-Sleep -Seconds 5
    }
} finally {
    $lease.Dispose()
}
