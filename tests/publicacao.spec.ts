import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('abre o mapa público com tiles reais, busca fora da prancha e ficha', async ({ page }) => {
  const erros: string[] = []
  page.on('pageerror', (erro) => erros.push(erro.message))
  const resposta = await page.goto('/')
  expect(resposta?.status()).toBe(200)
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
  await expect(page.locator('.map-area')).toHaveAttribute('data-mapa-base', 'pronta', { timeout: 20000 })
  await expect(page.getByRole('heading', { name: 'Mapa UNESP', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(scan.violations).toEqual([])
  await page.getByRole('combobox', { name: 'Buscar no mapa' }).fill('Avenida Nacoes Unidas')
  await page.getByRole('option', { name: /Avenida Nações Unidas.*Avenida/ }).first().click()
  await expect(page.getByRole('heading', { name: 'Avenida Nações Unidas', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: '© OpenStreetMap' })).toBeVisible()
  expect(erros).toEqual([])
})

test('permite ajustar o pino e abrir o formulário no endereço público', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Adicionar ponto' }).click()
  const coordenadas = page.getByLabel('Coordenadas do pino')
  const anterior = await coordenadas.textContent()
  await page.getByRole('button', { name: 'Pino do novo registro' }).press('ArrowRight')
  await expect(coordenadas).not.toHaveText(anterior!)
  await page.getByRole('button', { name: 'Confirmar local' }).click()
  await expect(page.getByLabel('Nome do local ou título')).toBeVisible()
  await page.getByRole('combobox', { name: 'Categoria *', exact: true }).click()
  await page.getByRole('option', { name: 'Educação', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Categoria *', exact: true })).toHaveText('Educação')
  // Não envia registros neste teste de abertura pública.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
