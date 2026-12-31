import { expect, test } from '@playwright/test'
import { simularTiles } from './tiles'

test('permite recuperar a consulta de campo sem interromper a cartografia', async ({ page }) => {
  await simularTiles(page, false, true)
  let indisponivel = true
  await page.route('**/rest/v1/pontos_publicados?**', (route) => route.fulfill({
    status: indisponivel ? 503 : 200,
    contentType: 'application/json',
    body: indisponivel ? '{}' : '[]',
  }))
  await page.goto('/')
  const camadas = page.getByRole('button', { name: 'Camadas', exact: true })
  if (await camadas.getAttribute('aria-expanded') !== 'true') await camadas.click()
  const estado = page.locator('.public-records-state').getByRole('status')
  await expect(estado).not.toHaveText('Atualizando registros aprovados…')
  if (await estado.textContent() === 'A consulta aos registros de campo ainda não está configurada.') {
    await expect(page.getByRole('checkbox', { name: 'Educação' })).toBeChecked()
    return
  }
  await expect(page.getByText('Não foi possível atualizar os registros de campo. Tente novamente.')).toBeAttached()
  await expect(page.getByRole('checkbox', { name: 'Educação' })).toBeChecked()
  indisponivel = false
  await page.getByRole('button', { name: 'Atualizar pontos aprovados' }).click()
  await expect(page.getByText('Os pontos aprovados aparecem nas respectivas camadas.')).toBeVisible()
})
