import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// @ts-expect-error Node module without type declarations
import { evidencePlugin } from './engine/projection.mjs'
// @ts-expect-error Node module without type declarations
import { platformEvidencePlugin } from './engine/platform/evidence-api.mjs'
// @ts-expect-error Node module without type declarations
import { runtimePlugin } from './engine/platform/runtime-api.mjs'

export default defineConfig({
  plugins: [react(), evidencePlugin(), platformEvidencePlugin(), runtimePlugin()],
  envDir: false,
  server: {
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml',
        '**/.git/**', '**/.proofshift/**', '**/runs/local/**'],
    },
  },
})
