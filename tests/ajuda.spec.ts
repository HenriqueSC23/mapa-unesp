import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { simularTiles } from './tiles'

// Percursos completos incluem várias mudanças de painel e verificações axe em WebKit.
test.describe.configure({ timeout: 60_000 })

async function abrir(page: Page, nome: string) {
  await page.getByRole('button', { name: 'Ajuda', exact: true }).click()
  await page.getByRole('button', { name: new RegExp('^' + nome) }).click()
  await expect(page.locator('.driver-popover')).toBeVisible()
}

async function proximo(page: Page, titulo: string) {
  await page.getByRole('button', { name: 'Próximo', exact: true }).click()
  await expect(page.locator('.driver-popover-title')).toHaveText(titulo)
}

test('carrega a biblioteca sob demanda e percorre a consulta com teclado e foco', async ({ page }, testInfo) => {
  await simularTiles(page)
  const carregados: string[] = []
  page.on('request', (pedido) => { if (/\/assets\/Ajuda-.*\.js/.test(pedido.url())) carregados.push(pedido.url()) })
  await page.goto('/')
  await expect(page.getByRole('combobox', { name: 'Buscar no mapa' })).toBeVisible()
  expect(carregados).toHaveLength(0)
  await page.getByRole('button', { name: 'Ajuda', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Como usar o mapa' })).toBeVisible()
  expect(carregados).toHaveLength(1)
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Ajuda', exact: true })).toBeFocused()
  await abrir(page, 'Conhecer o mapa')
  await expect(page.locator('.driver-popover-title')).toHaveText('Busque um lugar em Bauru')
  await expect(page.locator('.driver-popover-progress-text')).toHaveText('1 de 7')
  await page.screenshot({ path: testInfo.outputPath('guia-consulta.png') })
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
  await proximo(page, 'Entenda o recorte')
  await page.getByRole('button', { name: 'Voltar', exact: true }).click()
  await expect(page.locator('.driver-popover-title')).toHaveText('Busque um lugar em Bauru')
  await proximo(page, 'Entenda o recorte')
  await proximo(page, 'Escolha as camadas')
  await expect(page.locator('.layer-list')).toHaveClass(/driver-active-element/)
  await proximo(page, 'Filtre os conjuntos habitacionais')
  await proximo(page, 'Consulte os símbolos')
  await expect(page.getByRole('heading', { name: 'Legenda do mapa' })).toBeVisible()
  await proximo(page, 'Abra a ficha de um local')
  await proximo(page, 'Volte à ajuda quando precisar')
  await page.getByRole('button', { name: 'Concluir guia', exact: true }).click()
  await expect(page.locator('.driver-popover')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Ajuda', exact: true })).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('guia de cadastro mantém os campos e a foto e não envia registros', async ({ page }, testInfo) => {
  await simularTiles(page)
  const escritas: string[] = []
  page.on('request', (pedido) => { if (pedido.method() === 'POST' && /\/(rest|auth|storage)\/v1\//.test(pedido.url())) escritas.push(pedido.url()) })
  await page.goto('/')
  await abrir(page, 'Cadastrar um ponto')
  await expect(page.locator('.driver-popover-title')).toHaveText('Marque o local')
  await proximo(page, 'Ajuste o pino')
  await proximo(page, 'Descreva o que encontrou')
  await proximo(page, 'Escolha a categoria')
  await proximo(page, 'Registre a observação e a origem')
  await proximo(page, 'Identificação protegida')
  await proximo(page, 'Inclua uma foto, se desejar')
  await page.screenshot({ path: testInfo.outputPath('guia-foto.png') })
  await proximo(page, 'Envie para revisão')
  await page.getByRole('button', { name: 'Concluir guia', exact: true }).click()
  await page.getByLabel('Nome do local ou título').fill('Rascunho sintético do guia')
  await page.getByLabel('Observação').fill('Conteúdo mantido ao abrir a ajuda.')
  await page.getByLabel('Quem está registrando').fill('Pessoa sintética')
  await page.getByLabel('Escolher foto', { exact: true }).setInputFiles({
    name: 'foto-sintetica.jpg', mimeType: 'image/jpeg',
    buffer: Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAACAAIDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAL/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAwT/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCgBon/2Q==', 'base64'),
  })
  await expect(page.locator('.registration-photo img')).toBeVisible()
  const foto = await page.locator('.registration-photo img').getAttribute('src')
  await abrir(page, 'Cadastrar um ponto')
  await expect(page.locator('.driver-popover-title')).toHaveText('Descreva o que encontrou')
  await page.keyboard.press('Escape')
  await expect(page.getByLabel('Nome do local ou título')).toHaveValue('Rascunho sintético do guia')
  await expect(page.getByLabel('Observação')).toHaveValue('Conteúdo mantido ao abrir a ajuda.')
  await expect(page.getByLabel('Quem está registrando')).toHaveValue('Pessoa sintética')
  await expect(page.locator('.registration-photo img')).toHaveAttribute('src', foto!)
  await page.getByRole('button', { name: 'Ajuda', exact: true }).click()
  await expect(page.getByRole('button', { name: /^Conhecer o mapa/ })).toBeDisabled()
  await expect(page.getByRole('button', { name: /^Revisar registros/ })).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(page.getByLabel('Nome do local ou título')).toHaveValue('Rascunho sintético do guia')
  await expect(page.getByRole('heading', { name: 'Fechar este cadastro?' })).toHaveCount(0)
  expect(escritas).toEqual([])
})

test('orienta a revisão sem conceder acesso e permite repetir o guia', async ({ page }) => {
  await simularTiles(page)
  await page.goto('/')
  await abrir(page, 'Revisar registros')
  await expect(page.locator('.driver-popover-title')).toHaveText('Acesso da equipe revisora')
  await proximo(page, 'Primeiro acesso')
  await proximo(page, 'Conferência e aprovação')
  await proximo(page, 'Continue depois de entrar')
  await page.getByRole('button', { name: 'Concluir guia', exact: true }).click()
  await expect(page.locator('.review-queue, .review-detail')).toHaveCount(0)
  await abrir(page, 'Revisar registros')
  await expect(page.locator('.driver-popover-title')).toHaveText('Acesso da equipe revisora')
  await page.getByRole('button', { name: 'Fechar guia' }).click()
  await expect(page.getByRole('button', { name: 'Ajuda', exact: true })).toBeFocused()
})

test('mantém convite dispensado e ajuda utilizável em tela estreita e sem localStorage', async ({ page }) => {
  await simularTiles(page)
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Dispensar convite de ajuda' }).click()
  await page.reload()
  await expect(page.getByRole('complementary', { name: 'Guia para novos usuários' })).toHaveCount(0)
  await page.addInitScript(() => { Storage.prototype.getItem = () => { throw new Error('Armazenamento indisponível') }; Storage.prototype.setItem = () => { throw new Error('Armazenamento indisponível') } })
  await page.reload()
  await abrir(page, 'Conhecer o mapa')
  for (let i = 0; i < 7; i++) {
    const limites = await page.locator('.driver-popover').boundingBox()
    expect(limites).not.toBeNull()
    expect(limites!.x).toBeGreaterThanOrEqual(0)
    expect(limites!.x + limites!.width).toBeLessThanOrEqual(320)
    expect(limites!.y).toBeGreaterThanOrEqual(0)
    expect(limites!.y + limites!.height).toBeLessThanOrEqual(640)
    if (i < 6) {
      const atual = await page.locator('.driver-popover-title').textContent()
      await page.getByRole('button', { name: 'Próximo', exact: true }).click()
      await expect(page.locator('.driver-popover-title')).not.toHaveText(atual!)
    }
  }
  await page.keyboard.press('Escape')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
