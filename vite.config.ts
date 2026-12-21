import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// @ts-expect-error Node module without type declarations
import { evidencePlugin } from './engine/projection.mjs'

export default defineConfig({
  plugins: [react(), evidencePlugin()],
  server: {
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.proofshift/**', '**/runs/local/**'],
    },
  },
})
