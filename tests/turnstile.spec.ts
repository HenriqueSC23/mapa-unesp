import { expect, test } from '@playwright/test'
import { simularTiles } from './tiles'

// Simula o contrato do widget e da API. Nenhum desafio real é resolvido.
test.beforeEach(async ({ page }) => {
  await simularTiles(page)
  await page.route('https://mapa-teste.supabase.co/rest/v1/pontos_publicados*', (route) => route.fulfill({ json: [] }))
  await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js*', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `window.turnstile = {
      render(element, options) {
        const token = document.createElement('button')
        token.type = 'button'; token.textContent = 'Concluir verificação sintética'
        token.onclick = () => options.callback('token-sintetico')
        const expirar = document.createElement('button')
        expirar.type = 'button'; expirar.textContent = 'Expirar verificação sintética'
        expirar.onclick = () => options['expired-callback']()
        element.append(token, expirar)
        return 'widget-sintetico'
      },
      remove() {}
    }`,
  }))
})

test('bloqueia envio sem verificação, invalida token expirado e mantém dados após falha', async ({ page }) => {
  const tokens: string[] = []
  await page.route('https://mapa-teste.supabase.co/auth/v1/signup*', async (route) => {
    tokens.push((route.request().postDataJSON() as { gotrue_meta_security: { captcha_token: string } }).gotrue_meta_security.captcha_token)
    await route.fulfill({ status: 400, json: { msg: 'Falha sintética', error_code: 'captcha_failed' } })
  })
  await page.goto('/')
  expect(await page.locator('script[src*="challenges.cloudflare.com"]').count()).toBe(0)
  await page.getByRole('button', { name: 'Adicionar ponto' }).click()
  await page.getByRole('button', { name: 'Confirmar local' }).click()
  await page.getByLabel('Nome do local ou título').fill('Registro sintético')
  await page.getByLabel('Quem está registrando').fill('Pessoa sintética')
  await page.getByRole('combobox', { name: 'Categoria *', exact: true }).click()
  await page.getByRole('option', { name: 'Educação', exact: true }).click()
  const enviar = page.getByRole('button', { name: 'Enviar para revisão' })
  await expect(enviar).toBeDisabled()
  await page.getByRole('button', { name: 'Concluir verificação sintética' }).click()
  await expect(enviar).toBeEnabled()
  await page.getByRole('button', { name: 'Expirar verificação sintética' }).click()
  await expect(enviar).toBeDisabled()
  await page.getByRole('button', { name: 'Concluir verificação sintética' }).click()
  await enviar.click()
  await expect(page.getByRole('alert')).toContainText('Seus dados foram mantidos')
  expect(tokens).toEqual(['token-sintetico'])
  await expect(page.getByLabel('Nome do local ou título')).toHaveValue('Registro sintético')
  await expect(page.getByRole('button', { name: 'Tentar novamente', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Concluir verificação sintética' }).click()
  await expect(page.getByRole('button', { name: 'Tentar novamente', exact: true })).toBeEnabled()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('protege o login da revisão e renova a verificação depois de recusa', async ({ page }) => {
  const tokens: string[] = []
  await page.route('https://mapa-teste.supabase.co/auth/v1/token*', async (route) => {
    tokens.push((route.request().postDataJSON() as { gotrue_meta_security: { captcha_token: string } }).gotrue_meta_security.captcha_token)
    await route.fulfill({ status: 400, json: { msg: 'Acesso sintético recusado', error_code: 'invalid_credentials' } })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Revisão', exact: true }).click()
  await page.getByLabel('E-mail', { exact: true }).fill('teste@example.com')
  await page.getByLabel('Senha', { exact: true }).fill('senha-sintetica')
  const entrar = page.getByRole('button', { name: 'Entrar', exact: true })
  await expect(entrar).toBeDisabled()
  await page.getByRole('button', { name: 'Concluir verificação sintética' }).click()
  await entrar.click()
  await expect(page.getByRole('alert')).toContainText('Não foi possível entrar')
  expect(tokens).toEqual(['token-sintetico'])
  await expect(entrar).toBeDisabled()
  await page.getByRole('button', { name: 'Concluir verificação sintética' }).click()
  await expect(entrar).toBeEnabled()
})

test('permite recarregar a verificação quando o script falha', async ({ page }) => {
  await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js*', (route) => route.abort())
  await page.goto('/')
  await page.getByRole('button', { name: 'Revisão', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Não foi possível concluir a verificação')
  await page.unroute('https://challenges.cloudflare.com/turnstile/v0/api.js*')
  // Restaura somente a simulação do widget, sem depender da rede externa.
  await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js*', (route) => route.fulfill({
    contentType: 'text/javascript', body: `window.turnstile = {render(el, op) {op.callback('novo-token-sintetico'); return 'widget'}, remove() {}}`,
  }))
  await page.getByRole('button', { name: 'Recarregar verificação' }).click()
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeEnabled()
})

test('oferece recuperação quando o widget carrega sem responder e permite reabrir o formulário', async ({ page }) => {
  await page.clock.install()
  await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js*', (route) => route.fulfill({
    contentType: 'text/javascript', body: `let chamadas = 0;
      window.turnstile = {
        render(el, op) {
          chamadas++;
          el.textContent = 'Widget sintético aguardando';
          if (chamadas > 1) op.callback('token-sintetico-recuperado');
          return String(chamadas);
        }, remove() {}
      };`,
  }))
  await page.goto('/')
  await page.getByRole('button', { name: 'Revisão', exact: true }).click()
  await expect(page.getByText('Widget sintético aguardando')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeDisabled()
  await page.clock.fastForward(20_001)
  await expect(page.getByRole('alert')).toContainText('Não foi possível concluir a verificação')
  await page.getByRole('button', { name: 'Recarregar verificação', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeEnabled()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByRole('button', { name: 'Revisão', exact: true }).click()
  await page.getByRole('button', { name: 'Revisão', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeEnabled()
})
