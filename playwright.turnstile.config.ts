import { defineConfig } from '@playwright/test'
import consulta from './playwright.config'

export default defineConfig({
  ...consulta,
  testIgnore: [],
  testMatch: '**/turnstile.spec.ts',
  outputDir: 'test-results/turnstile',
  use: { ...consulta.use, baseURL: 'http://127.0.0.1:4177' },
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4177 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4177',
    env: {
      VITE_SUPABASE_URL: 'https://mapa-teste.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'chave-publica-sintetica',
      VITE_TURNSTILE_SITE_KEY: 'widget-sintetico',
    },
  },
})
