import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.PLAYWRIGHT_PORT ?? 4173)
const baseURL = 'http://127.0.0.1:' + port

export default defineConfig({
  testDir: './tests',
  testIgnore: ['**/cadastro.spec.ts', '**/revisao.spec.ts', '**/turnstile.spec.ts', '**/publicacao.spec.ts'],
  reporter: 'list',
  outputDir: 'test-results/consulta',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'android', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 800 } } },
    { name: 'iphone', use: { ...devices['iPhone 13'], viewport: { width: 390, height: 844 } } },
  ],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port ' + port + ' --strictPort --bypass-lock',
    url: baseURL,
    reuseExistingServer: false,
  },
})
