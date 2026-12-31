import { execFileSync } from 'node:child_process'
import { defineConfig } from '@playwright/test'
import consulta from './playwright.config'

// Somente credenciais públicas locais são repassadas ao build de navegador.
const ambiente = JSON.parse(execFileSync(process.execPath, ['node_modules/supabase/dist/supabase.js', 'status', '-o', 'json'],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) as Record<string, string>
if (new URL(ambiente.API_URL).hostname !== '127.0.0.1') throw new Error('Use o Supabase local nos testes de cadastro.')
export default defineConfig({
  ...consulta,
  testIgnore: [],
  testMatch: '**/cadastro.spec.ts',
  outputDir: 'test-results/cadastro',
  use: { ...consulta.use, baseURL: 'http://127.0.0.1:4175' },
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4175 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4175',
    env: { VITE_SUPABASE_URL: ambiente.API_URL, VITE_SUPABASE_PUBLISHABLE_KEY: ambiente.ANON_KEY },
  },
})
