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

test('exibe o ponto enviado no celular fora da prancha mantendo a foto restrita', async ({ page, request }, testInfo) => {
  const id = process.env.MAPA_TESTE_CELULAR_ID
  const url = process.env.MAPA_SUPABASE_URL
  const chave = process.env.MAPA_SUPABASE_PUBLISHABLE_KEY
  test.skip(!id || !url || !chave, 'Informe um ponto sintético aprovado com foto privada e a configuração pública.')
  const headers = { apikey: chave! }
  const resposta = await request.get(url + '/rest/v1/pontos_publicados', { headers, params: { id: 'eq.' + id, select: '*' } })
  expect(resposta.status()).toBe(200)
  const registros = await resposta.json() as Array<Record<string, unknown>>
  expect(registros).toHaveLength(1)
  const registro = registros[0]
  expect(registro.foto_caminho).toBeNull()
  for (const campo of ['nome_autor', 'autor_id', 'revisor_id']) expect(registro).not.toHaveProperty(campo)
  const titulo = registro.titulo as string
  await page.goto('/')
  await page.getByRole('combobox', { name: 'Buscar no mapa' }).fill(titulo)
  await page.getByRole('option').filter({ hasText: titulo }).click()
  await expect(page.getByRole('heading', { name: titulo, exact: true })).toBeVisible()
  const expandir = page.getByRole('button', { name: 'Expandir detalhes' })
  if (await expandir.isVisible()) await expandir.click()
  await expect(page.getByRole('dialog')).toContainText('Sistema viário')
  await expect(page.getByRole('dialog')).toContainText('Fora do recorte da prancha')
  await expect(page.getByRole('button', { name: 'Ver foto do local', exact: true })).toHaveCount(0)
  for (const prefixo of ['object/authenticated/', 'object/info/authenticated/']) {
    const foto = await request.get(url + '/storage/v1/' + prefixo + 'fotos-campo/' + id + '/foto.jpg', { headers })
    expect([400, 401, 403, 404]).toContain(foto.status())
  }
  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(scan.violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: testInfo.outputPath('ponto-celular-foto-privada.png'), fullPage: true })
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

test('mostra o registro de demonstração aprovado em sessão pública nova', async ({ page, request }, testInfo) => {
  const id = process.env.MAPA_TESTE_REGISTRO_ID
  const url = process.env.MAPA_SUPABASE_URL
  const chave = process.env.MAPA_SUPABASE_PUBLISHABLE_KEY
  test.skip(!id || !url || !chave, 'Informe um registro sintético aprovado e a configuração pública do Supabase.')
  const headers = { apikey: chave! }
  const consulta = await request.get(url + '/rest/v1/pontos_publicados', {
    headers, params: { id: 'eq.' + id, select: '*' },
  })
  expect(consulta.status()).toBe(200)
  const registros = await consulta.json() as Array<Record<string, unknown>>
  expect(registros).toHaveLength(1)
  const registro = registros[0]
  expect(registro).not.toHaveProperty('nome_autor')
  expect(registro).not.toHaveProperty('autor_id')
  expect(registro).not.toHaveProperty('revisor_id')
  expect(registro.foto_caminho).toBe(id + '/foto.jpg')
  const titulo = registro.titulo as string
  const categoria = registro.categoria as string
  // Cada projeto do Playwright inicia um contexto sem sessões da revisão ou do cadastro.
  await page.goto('/')
  await page.getByRole('combobox', { name: 'Buscar no mapa' }).fill(titulo)
  await page.getByRole('option').filter({ hasText: titulo }).click()
  await expect(page.getByRole('heading', { name: titulo, exact: true })).toBeVisible()
  const expandir = page.getByRole('button', { name: 'Expandir detalhes' })
  if (await expandir.isVisible()) await expandir.click()
  await expect(page.getByText('Contribuição de campo aprovada', { exact: true })).toBeVisible()
  await expect(page.getByRole('dialog')).toContainText(categoria)
  await expect(page.getByText('Autoria sintética privada', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Ver foto do local' }).click()
  const foto = page.getByRole('img', { name: 'Foto do local', exact: true })
  await expect(foto).toBeVisible()
  await expect.poll(() => foto.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
  expect(await page.evaluate(() => Object.keys(localStorage).some((key) => key === 'mapa-unesp-revisao' || key.endsWith('-auth-token')))).toBe(false)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(scan.violations).toEqual([])
  await page.screenshot({ path: testInfo.outputPath('ficha-publica-aprovada.png'), fullPage: true })
  await page.getByRole('button', { name: 'Camadas', exact: true }).click()
  const camada = page.getByRole('checkbox', { name: categoria, exact: true })
  await camada.uncheck()
  await expect(page.getByRole('button', { name: titulo, exact: true })).toHaveCount(0)
  await camada.check()
  await expect(page.getByRole('button', { name: titulo, exact: true })).toBeAttached()

  const original = await request.get(url + '/rest/v1/registros_campo', { headers, params: { id: 'eq.' + id, select: '*' } })
  expect([401, 403]).toContain(original.status())
  const arquivo = await request.get(url + '/storage/v1/object/authenticated/fotos-campo/' + id + '/foto.jpg', { headers })
  expect(arquivo.status()).toBe(200)
  expect(arquivo.headers()['content-type']).toContain('image/jpeg')
  expect((await arquivo.body()).length).toBeLessThanOrEqual(500000)
  const info = await request.get(url + '/storage/v1/object/info/authenticated/fotos-campo/' + id + '/foto.jpg', { headers })
  expect(info.status()).toBe(200)
  const dadosFoto = await info.json() as Record<string, unknown>
  expect(dadosFoto).not.toHaveProperty('owner')
  expect(dadosFoto).not.toHaveProperty('owner_id')
  expect(dadosFoto).not.toHaveProperty('ownerId')
  expect(JSON.stringify(dadosFoto)).not.toContain('Autoria sintética privada')
  const assinar = await request.post(url + '/storage/v1/object/sign/fotos-campo/' + id + '/foto.jpg', { headers, data: { expiresIn: 60 } })
  expect([400, 401, 403, 404]).toContain(assinar.status())
  const listar = await request.post(url + '/storage/v1/object/list/fotos-campo', { headers, data: { prefix: '', limit: 100 } })
  expect(listar.status()).toBe(200)
  expect(await listar.json()).toEqual([])
})
