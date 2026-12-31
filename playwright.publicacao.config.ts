import { defineConfig } from '@playwright/test'
import consulta from './playwright.config'

// Somente leitura da versão publicada. A jornada com escrita é feita com dados
// sintéticos identificados depois da configuração do Supabase hospedado.
export default defineConfig({
  ...consulta,
  testIgnore: [],
  testMatch: '**/publicacao.spec.ts',
  outputDir: 'test-results/publicacao',
  use: { ...consulta.use, baseURL: process.env.MAPA_PUBLICADO_URL ?? 'https://mapa-unesp-gray.vercel.app' },
  webServer: undefined,
})
