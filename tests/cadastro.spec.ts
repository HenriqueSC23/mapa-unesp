import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { simularTiles } from './tiles'

const ambiente = JSON.parse(execFileSync(process.execPath, ['node_modules/supabase/dist/supabase.js', 'status', '-o', 'json'],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) as Record<string, string>
if (new URL(ambiente.API_URL).hostname !== '127.0.0.1') throw new Error('Este teste usa somente dados sintéticos locais.')
async function bancoDaSessao(page: Page) {
  const token = await page.evaluate(() => {
    const chave = Object.keys(localStorage).find((item) => item.startsWith('sb-') && item.endsWith('-auth-token'))
    return chave ? (JSON.parse(localStorage.getItem(chave)!) as { access_token: string }).access_token : ''
  })
  return createClient(ambiente.API_URL, ambiente.ANON_KEY, {
    auth: { persistSession: false }, global: { headers: { Authorization: 'Bearer ' + token } },
  })
}

async function escolher(page: Page, campo: string, valor: string) {
  await page.getByRole('combobox', { name: campo, exact: true }).click()
  await page.getByRole('option', { name: valor, exact: true }).click()
}
async function iniciar(page: Page) {
  await simularTiles(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Adicionar ponto' }).click()
  await expect(page.getByRole('heading', { name: 'Marcar local' })).toBeVisible()
}
async function preencher(page: Page, titulo: string) {
  await page.getByLabel('Nome do local ou título').fill(titulo)
  await escolher(page, 'Categoria *', 'Educação')
  await escolher(page, 'Tipo de local', 'Escola')
  await page.getByLabel('Quem está registrando').fill('Autoria sintética privada')
}
async function salvo(page: Page, titulo: string) {
  const banco = await bancoDaSessao(page)
  const resposta = await banco.from('registros_campo').select('*').eq('titulo', titulo)
  expect(resposta.error).toBeNull()
  expect(resposta.data).toHaveLength(1)
  expect(resposta.data![0].status).toBe('pendente')
  return resposta.data![0]
}

test('marca manualmente com localização negada, corrige campos e envia sem foto', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'geolocation', { value: {
      getCurrentPosition: (_ok: unknown, erro: (valor: { code: number }) => void) => erro({ code: 1 }),
    } })
  })
  const titulo = 'Sem foto ' + randomUUID()
  await iniciar(page)
  await page.getByRole('button', { name: 'Usar minha localização' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Não foi possível usar sua localização' })).toBeVisible()
  const coordenadas = page.getByLabel('Coordenadas do pino')
  const anterior = await coordenadas.textContent()
  const pino = page.getByRole('button', { name: 'Pino do novo registro' })
  await pino.press('ArrowRight')
  await expect(coordenadas).not.toHaveText(anterior!)
  const valor = await coordenadas.textContent()
  await page.getByRole('button', { name: 'Confirmar local' }).click()
  await page.getByRole('button', { name: 'Enviar para revisão' }).click()
  await expect(page.getByLabel('Nome do local ou título')).toBeFocused()
  await preencher(page, titulo)
  await escolher(page, 'Categoria *', 'Problemas identificados pelos moradores')
  await page.getByRole('button', { name: 'Enviar para revisão' }).click()
  await expect(page.getByLabel('Observação')).toBeFocused()
  await page.getByLabel('Observação').fill('Observação sintética para teste.')
  await page.getByRole('button', { name: 'Ajustar', exact: true }).click()
  await expect(coordenadas).toHaveText(valor!)
  await page.getByRole('button', { name: 'Confirmar local' }).click()
  await expect(page.getByLabel('Nome do local ou título')).toHaveValue(titulo)
  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(scan.violations).toEqual([])
  await page.getByRole('button', { name: 'Enviar para revisão' }).click()
  await expect(page.getByRole('heading', { name: 'Registro enviado para revisão' })).toBeVisible({ timeout: 20000 })
  const registro = await salvo(page, titulo)
  expect(registro.foto_caminho).toBeNull()
  expect(registro.longitude).toBeCloseTo(Number(valor!.split(', ')[1]), 5)
  await page.getByRole('button', { name: 'Voltar ao mapa' }).click()
  await expect(page.getByRole('button', { name: 'Adicionar ponto' })).toBeFocused()
})

test('valida a imagem, comprime a foto e recupera respostas perdidas sem duplicar', async ({ page }) => {
  const titulo = 'Com foto ' + randomUUID()
  await iniciar(page)
  await page.getByRole('button', { name: 'Confirmar local' }).click()
  await preencher(page, titulo)
  await page.getByLabel('Escolher foto', { exact: true }).setInputFiles({
    name: 'invalida.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('arquivo de teste inválido'),
  })
  await expect(page.getByRole('alert')).toContainText('Não foi possível abrir essa imagem')
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1800
    canvas.height = 1200
    const ctx = canvas.getContext('2d')!
    const dados = ctx.createImageData(canvas.width, canvas.height)
    for (let i = 0; i < dados.data.length; i += 4) {
      dados.data[i] = i % 256
      dados.data[i + 1] = (i * 13) % 256
      dados.data[i + 2] = (i * 37) % 256
      dados.data[i + 3] = 255
    }
    ctx.putImageData(dados, 0, 0)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  await page.getByLabel('Escolher foto', { exact: true }).setInputFiles({
    name: 'foto-sintetica.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64'),
  })
  await expect(page.getByRole('img', { name: 'Prévia da foto do local' })).toBeVisible()
  let uploadPerdido = false
  await page.route('**/storage/v1/object/fotos-campo/**', async (route) => {
    if (route.request().method() === 'POST' && !uploadPerdido) {
      uploadPerdido = true
      await route.fetch()
      await route.abort('failed')
    } else await route.continue()
  })
  let respostaPerdida = false
  await page.route('**/rest/v1/rpc/enviar_registro', async (route) => {
    if (!respostaPerdida) {
      respostaPerdida = true
      await route.fetch()
      await route.abort('failed')
    } else await route.continue()
  })
  await page.getByRole('button', { name: 'Enviar para revisão' }).click()
  await expect(page.getByRole('alert')).toContainText('Seus dados foram mantidos', { timeout: 20000 })
  await expect(page.getByLabel('Nome do local ou título')).toHaveValue(titulo)
  await page.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(page.getByRole('heading', { name: 'Registro enviado para revisão' })).toBeVisible({ timeout: 20000 })
  const registro = await salvo(page, titulo)
  expect(uploadPerdido).toBe(true)
  expect(registro.foto_caminho).toBe(registro.id + '/foto.jpg')
  const foto = await (await bancoDaSessao(page)).storage.from('fotos-campo').download(registro.foto_caminho)
  expect(foto.error).toBeNull()
  expect(foto.data!.size).toBeLessThanOrEqual(500000)
  expect(foto.data!.type).toContain('image/jpeg')
})

test('localiza pela busca e preserva preenchimento ao desistir de fechar', async ({ page }) => {
  await iniciar(page)
  await page.getByRole('combobox', { name: 'Buscar no mapa' }).fill('Avenida Nações Unidas')
  await page.getByRole('option', { name: /Avenida Nações Unidas/ }).first().click()
  await page.getByRole('button', { name: 'Confirmar local' }).click()
  await page.getByLabel('Nome do local ou título').fill('Cadastro em andamento')
  await page.getByRole('button', { name: /Fechar painel|Ocultar painel/ }).click()
  await expect(page.getByRole('heading', { name: 'Fechar este cadastro?' })).toBeVisible()
  await page.getByRole('button', { name: 'Continuar preenchendo' }).click()
  await expect(page.getByLabel('Nome do local ou título')).toHaveValue('Cadastro em andamento')
})

test('confere a localização encontrada, arrasta o pino e recusa formatos e tamanhos inválidos', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'geolocation', { value: {
      getCurrentPosition: (ok: (valor: { coords: { latitude: number; longitude: number } }) => void) =>
        ok({ coords: { latitude: -22.31, longitude: -49.08 } }),
    } })
  })
  await iniciar(page)
  await page.getByRole('button', { name: 'Usar minha localização' }).click()
  await expect(page.getByLabel('Coordenadas do pino')).toHaveText('-22.310000, -49.080000')
  const pino = page.getByRole('button', { name: 'Pino do novo registro' })
  const area = await pino.boundingBox()
  expect(area).toBeTruthy()
  await page.mouse.move(area!.x + 15, area!.y + 15)
  await page.mouse.down()
  await page.mouse.move(area!.x + 60, area!.y + 40, { steps: 6 })
  await page.mouse.up()
  await expect(page.getByLabel('Coordenadas do pino')).not.toHaveText('-22.310000, -49.080000')
  await page.getByRole('button', { name: 'Confirmar local' }).click()
  const arquivo = page.getByLabel('Escolher foto', { exact: true })
  await arquivo.setInputFiles({ name: 'texto.txt', mimeType: 'text/plain', buffer: Buffer.from('teste') })
  await expect(page.getByRole('alert')).toContainText('Escolha uma foto JPEG, PNG ou WebP')
  await arquivo.setInputFiles({ name: 'grande.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(20_000_001) })
  await expect(page.getByRole('alert')).toContainText('até 20 MB')
})
