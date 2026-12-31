import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { simularTiles } from './tiles'

test('mantém a referência acessível ao painel durante o carregamento do código', async ({ page }) => {
  await simularTiles(page)
  let liberar!: () => void
  const liberacao = new Promise<void>((resolve) => { liberar = resolve })
  await page.route('**/assets/Painel-*.js', async (route) => { await liberacao; await route.continue() })
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    const camadas = page.getByRole('button', { name: 'Camadas', exact: true })
    if (await camadas.getAttribute('aria-expanded') !== 'true') await camadas.click()
    await expect(page.getByRole('status').filter({ hasText: 'Carregando painel…' })).toBeAttached()
    await expect(camadas).toHaveAttribute('aria-controls', 'painel-consulta')
    await expect(page.locator('#painel-consulta')).toHaveCount(1)
  } finally { liberar() }
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('abre em português, sem rolagem horizontal nem violações automatizadas', async ({ page }) => {
  await simularTiles(page)
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Mapa UNESP', exact: true })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  const camadas = page.getByRole('button', { name: 'Camadas', exact: true })
  if (await camadas.getAttribute('aria-expanded') === 'true') await expect(page.getByRole('dialog')).toBeVisible()
  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(scan.violations).toEqual([])
})

test('antecipa somente o tile da vista inicial nas telas previstas', async ({ page }) => {
  await simularTiles(page)
  const url = 'https://tile.openstreetmap.org/12/1489/2308.png'
  const requisicoes: string[] = []
  page.on('request', (request) => {
    if (request.url() === url) requisicoes.push(request.url())
  })
  await page.goto('/')
  await expect(page.locator('.map-area')).toHaveAttribute('data-mapa-base', 'pronta')
  const ativo = await page.evaluate((href) => {
    const link = document.querySelector<HTMLLinkElement>(`link[rel="preload"][href="${href}"]`)
    return Boolean(link && window.matchMedia(link.media).matches)
  }, url)
  if (ativo) {
    await expect(page.locator(`.leaflet-tile-loaded[src="${url}"]`)).toBeInViewport()
    expect(requisicoes).toHaveLength(1)
  } else {
    expect(requisicoes).toHaveLength(0)
  }
})
