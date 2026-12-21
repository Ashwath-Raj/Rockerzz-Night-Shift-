import { readFileSync, statfsSync } from 'node:fs'
import { buildRelease, git, testFile } from '../engine/release.mjs'
import { gates, acOnline } from '../engine/night.mjs'
import { requireVerdict } from '../engine/gates.mjs'
import { verify } from '../engine/verification.mjs'
import { refundKey } from '../apps/payments/key.mjs'
import { checkCandidate } from '../sponsors/tirion.mjs'

let step='choose preflight or qualify-check'
try {
  const mode=process.argv[2]
  if (!['preflight','qualify-check'].includes(mode)) throw new Error()
  const main=mode==='qualify-check'
  step='check clean source, dependencies, origin/main, local Ollama model and TIRION_BIN'
  for (const variable of ['GITHUB_TOKEN','SONAR_TOKEN'])
    console.log(variable,process.env[variable]?'configured':'absent · public reads only')
  const {manifest,digest}=await buildRelease({kind:main?'main':'smoke'})
  const env=manifest.environment
  console.log('Inspected',manifest.source.commit,manifest.tirion.version,manifest.model.name,manifest.model.digest)
  console.log('Release',digest)
  step='restore mains power and check PROOFSHIFT_AC_PATH freshness'
  if(!acOnline(env.power)) throw new Error()
  step='allow disk headroom on the evidence volume'
  const disk=statfsSync('.')
  if(disk.bavail*disk.bsize<env.launchBytes) throw new Error()
  step='check Linux Bubblewrap support and the public divergence fixture'
  if(checkCandidate('sponsors/divergence.mjs')!=='pass') throw new Error()
  step='check the independent refund regression'
  const checks=verify(refundKey,JSON.parse(readFileSync(testFile,'utf8')))
  if(checks.checked!==3354) throw new Error()
  step='check exact main, current origin/main and live GitHub and Sonar read access'
  if(main && git('rev-parse','origin/main')!==manifest.source.commit) throw new Error()
  const from=Date.now()
  const verdict=await gates(manifest)
  requireVerdict(manifest,verdict,{from})
  console.log('Main only',verdict.main.sha,verdict.main.analysis.key)
  console.log(main?'Main preflight completed.':'Smoke prerequisites only. Local candidate quality remains unverified.')
  console.log('No model inference, Tirion edit or qualification was launched.')
} catch {
  console.error('Preflight held. Please '+step+'.')
  process.exitCode=1
}
