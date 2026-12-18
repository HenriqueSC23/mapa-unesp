import { expect, test } from '@playwright/test'
import { simularTiles } from './tiles'

test('busca o conjunto pelo nome alternativo e identifica o perímetro aproximado', async ({ page }) => {
  await simularTiles(page)
  await page.goto('/')
  const busca = page.getByRole('combobox', { name: 'Buscar no mapa' })
  await busca.fill('Bauru XVI')
  await busca.press('ArrowDown')
  await expect(page.getByRole('listbox').locator('[role=option][data-highlighted]')).toContainText('Núcleo Habitacional Edson Francisco da Silva')
  await busca.press('Enter')

  await expect(page.getByRole('heading', { name: 'Núcleo Habitacional Edson Francisco da Silva' })).toBeVisible()
  await expect(page.getByText('Contorno aproximado', { exact: true })).toBeVisible()
  await expect(page.getByText('1985 · Anos 1980', { exact: true })).toBeAttached()
  await expect(page.getByRole('heading', { name: 'Núcleo Habitacional Edson Francisco da Silva' })).toBeFocused()
  const expandir = page.getByRole('button', { name: 'Expandir detalhes' })
  if (await expandir.isVisible()) {
    const painel = page.getByRole('dialog')
    await expandir.click()
    await expect(page.getByRole('button', { name: 'Recolher detalhes' })).toHaveAttribute('aria-expanded', 'true')
    await expect.poll(async () => {
      const limites = await painel.boundingBox()
      const feicao = await page.getByRole('region', { name: 'Mapa interativo de Bauru' })
        .getByRole('button', { name: 'Núcleo Habitacional Edson Francisco da Silva' }).boundingBox()
      return !!limites && !!feicao && feicao.y + feicao.height / 2 < limites.y
    }).toBe(true)
    await page.getByRole('button', { name: 'Ocultar painel' }).click()
    await expect(painel).toBeHidden()
  } else {
    await page.getByRole('button', { name: 'Fechar ficha' }).click()
  }
  await expect(busca).toBeFocused()
  await expect(busca).toHaveAttribute('aria-expanded', 'false')
})

test('encontra uma avenida fora do recorte e mostra a atribuição do mapa-base', async ({ page }) => {
  await simularTiles(page)
  await page.goto('/')
  await page.getByRole('combobox', { name: 'Buscar no mapa' }).fill('Avenida Nacoes Unidas')
  await page.getByRole('option', { name: /Avenida Nações Unidas.*Avenida/ }).first().click()
  await expect(page.getByRole('heading', { name: 'Avenida Nações Unidas', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: '© OpenStreetMap' })).toBeVisible()
})

test('combina camadas e aplica filtros de década e programa', async ({ page }) => {
  await simularTiles(page)
  await page.goto('/')
  const mobileCamadas = page.getByRole('group', { name: 'Controles da consulta' }).getByRole('button', { name: 'Camadas' })
  if (await mobileCamadas.getAttribute('aria-expanded') !== 'true') await mobileCamadas.click()

  await expect(page.getByText('8 feições visíveis')).toBeVisible()
  await page.getByRole('checkbox', { name: 'Educação' }).uncheck()
  await expect(page.getByText('6 feições visíveis')).toBeVisible()
  await page.getByLabel('Década').selectOption('1970')
  await expect(page.getByText('5 feições visíveis')).toBeVisible()
  await page.getByLabel('Década').selectOption('1980')
  await page.getByLabel('Programa').selectOption('COHAB')
  await expect(page.getByText('6 feições visíveis')).toBeVisible()
  await page.getByLabel('Programa').selectOption('MCMV')
  await expect(page.getByText('5 feições visíveis')).toBeVisible()
  const ativo = page.getByRole('button', { name: 'Remover filtro MCMV' })
  await expect(ativo).toBeVisible()
  await ativo.click()
  await expect(page.getByLabel('Programa')).toBeFocused()
  await expect(page.getByText('6 feições visíveis')).toBeVisible()
})

test('mantém busca e camadas quando os tiles falham', async ({ page }) => {
  await simularTiles(page, true)
  await page.goto('/')
  await expect(page.getByText(/Mapa-base indisponível/)).toBeVisible()
  const busca = page.getByRole('combobox', { name: 'Buscar no mapa' })
  await busca.fill('zaqxwu')
  await expect(page.getByText('Nenhum local encontrado no índice.')).toBeVisible()
  await busca.fill('Salvador Filardi')
  await page.getByRole('option', { name: /E.E. Salvador Filardi/ }).first().click()
  await expect(page.getByRole('heading', { name: 'E.E. Salvador Filardi' })).toBeVisible()
})

test('permite abrir uma feição do mapa pelo teclado', async ({ page }) => {
  await simularTiles(page)
  await page.goto('/')
  const mapa = page.getByRole('region', { name: 'Mapa interativo de Bauru' })
  const feicao = mapa.getByRole('button', { name: 'Hospital Manoel de Abreu' })
  await feicao.focus()
  await feicao.press('Enter')
  await expect(page.getByRole('heading', { name: 'Hospital Manoel de Abreu' })).toBeFocused()
  await expect(feicao).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(feicao).toBeFocused()
})
