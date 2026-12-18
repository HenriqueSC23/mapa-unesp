import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { simularTiles } from './tiles'

test('abre em português, sem rolagem horizontal nem violações automatizadas', async ({ page }) => {
  await simularTiles(page)
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Mapa UNESP', exact: true })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(scan.violations).toEqual([])
})
