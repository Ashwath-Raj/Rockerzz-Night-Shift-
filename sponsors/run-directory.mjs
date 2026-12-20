import * as fs from 'node:fs'

/**
 * Finds a trusted run directory based on a requested pattern.
 * @param {string} requested The specific directory path requested (e.g., '.proofshift/omega-abc123').
 * @returns {string} The trusted path if it strictly matches the request.
 * @throws {Error} If .proofshift is not a directory, or if the directory is not found.
 */
export function runDirectory(requested) {
  const proofshiftPath = '.proofshift'

  // Check if .proofshift exists and is a directory
  if (!fs.lstatSync(proofshiftPath).isDirectory()) {
    throw new Error('The .proofshift directory does not exist or is not a directory.')
  }

  const entries = fs.readdirSync(proofshiftPath, { withFileTypes: true })

  for (const entry of entries) {
    if (entry.isDirectory() && /^omega-[A-Za-z0-9]{6}$/.test(entry.name)) {
      const trustedPath = `${proofshiftPath}/${entry.name}`
      if (trustedPath === requested) {
        return trustedPath
      }
    }
  }

  throw new Error('Unknown run directory')
}
