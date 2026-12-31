import { defineConfig } from '@playwright/test'
import cadastro from './playwright.cadastro.config'

export default defineConfig({
  ...cadastro,
  testMatch: '**/revisao.spec.ts',
  outputDir: 'test-results/revisao',
})
