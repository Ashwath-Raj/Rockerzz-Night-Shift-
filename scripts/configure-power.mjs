import { closeSync, constants, fstatSync, openSync, readFileSync, writeFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

// The caller holds the power configuration lock. Keep the contents of an
// existing file and respect any explicit marker and binary paths.
export function configurePower(file, marker) {
  if (!marker || /["\\\r\n]/.test(marker)) throw new Error('Invalid power marker path')
  const handle = openSync(file, constants.O_NOFOLLOW | constants.O_NONBLOCK |
    constants.O_RDWR | constants.O_CREAT | constants.O_APPEND, 0o600)
  try {
    const stat = fstatSync(handle)
    const {mode, uid, nlink} = stat
    if (!stat.isFile() || nlink !== 1 || uid !== process.getuid() || (mode & 0o777) !== 0o600)
      throw new Error('Permission check failed for .env.local. Use a private regular file with mode 600.')
    const settings = parseEnv(readFileSync(handle, 'utf8'))
    if (!settings.PROOFSHIFT_AC_PATH) writeFileSync(handle, '\nPROOFSHIFT_AC_PATH="' + marker + '"\n', {flush:true})
  } finally {
    closeSync(handle)
  }
}

if (import.meta.main) {
  try {
    configurePower('.env.local', process.argv[2])
  } catch {
    console.error('Power setup held. Check the marker path and use a private .env.local file with mode 600.')
    process.exitCode = 1
  }
}
