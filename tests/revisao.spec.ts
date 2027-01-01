import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { simularTiles } from './tiles'

const ambiente = JSON.parse(execFileSync(process.execPath, ['node_modules/supabase/dist/supabase.js', 'status', '-o', 'json'],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) as Record<string, string>
if (new URL(ambiente.API_URL).hostname !== '127.0.0.1') throw new Error('Use apenas o Supabase local.')
const opcoes = { auth: { persistSession: false, autoRefreshToken: false } }
const admin = createClient(ambiente.API_URL, ambiente.SERVICE_ROLE_KEY, opcoes)
const publico = () => createClient(ambiente.API_URL, ambiente.ANON_KEY, opcoes)
const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAACAAIDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAL/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAwT/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCgBon/2Q==', 'base64')

async function conta(revisora = false) {
  const email = 'teste-revisao-' + randomUUID() + '@example.invalid'
  const password = randomUUID()
  const resposta = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  expect(resposta.error).toBeNull()
  const id = resposta.data.user!.id
  if (revisora) {
    expect(id).toMatch(/^[a-f0-9-]{36}$/)
    execFileSync('docker', ['exec', 'supabase_db_mapa-unesp', 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1',
      '-c', "insert into app_privado.revisores(usuario_id) values ('" + id + "');"], { stdio: 'ignore' })
  }
  const banco = publico()
  expect((await banco.auth.signInWithPassword({ email, password })).error).toBeNull()
  return { email, password, banco }
}
async function criarRegistro() {
  const autor = await conta()
  const id = randomUUID()
  const titulo = 'Contribuição sintética ' + id
  expect((await autor.banco.from('registros_campo').insert({
    id, titulo, nome_autor: 'Nome privado de teste', categoria: 'Assistência social', subcategoria: 'CRAS',
    observacao: 'Observação sintética para revisão.', origem: 'turma', latitude: -22.31, longitude: -49.11,
  })).error).toBeNull()
  expect((await autor.banco.storage.from('fotos-campo').upload(id + '/foto.jpg', jpeg, { contentType: 'image/jpeg' })).error).toBeNull()
  expect((await autor.banco.rpc('enviar_registro', { registro_id: id, com_foto: true })).error).toBeNull()
  return { id, titulo, autor }
}
async function entrar(page: Page, usuario: Awaited<ReturnType<typeof conta>>) {
  await page.bringToFront()
  await simularTiles(page, false, true)
  await page.goto('/')
  await page.getByRole('button', { name: 'Revisão', exact: true }).click()
  await page.getByLabel('E-mail', { exact: true }).fill(usuario.email)
  await page.getByLabel('Senha', { exact: true }).fill(usuario.password)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
}

test('guia acompanha a fila e o detalhe sem alterar a decisão nem a autorização da foto', async ({ page }, testInfo) => {
  test.setTimeout(60_000)
  const registro = await criarRegistro()
  const revisora = await conta(true)
  await entrar(page, revisora)
  await expect(page.locator('.review-queue')).toBeVisible()
  const decisoes: string[] = []
  page.on('request', (pedido) => { if (pedido.url().includes('/rpc/revisar_registro')) decisoes.push(pedido.url()) })
  const abrirGuia = async () => {
    await page.getByRole('button', { name: 'Ajuda', exact: true }).click()
    await page.getByRole('button', { name: /^Revisar registros/ }).click()
    await expect(page.locator('.driver-popover')).toBeVisible()
  }
  const avancar = async (titulo: string) => {
    await page.getByRole('button', { name: 'Próximo', exact: true }).click()
    await expect(page.locator('.driver-popover-title')).toHaveText(titulo)
  }
  await abrirGuia()
  await expect(page.locator('.driver-popover-title')).toHaveText('Organize a fila')
  await avancar('Encontre um registro')
  await avancar('Abra um item para conferir')
  await avancar('Publicação exige uma decisão')
  await page.getByRole('button', { name: 'Concluir guia', exact: true }).click()
  await page.locator('#revisar-' + registro.id).click()
  await page.getByRole('checkbox', { name: /Publicar a foto/ }).check()
  await abrirGuia()
  await expect(page.locator('.driver-popover-title')).toHaveText('Confira o registro')
  await avancar('Examine a foto')
  await avancar('Decida sobre a publicação da foto')
  await page.screenshot({ path: testInfo.outputPath('guia-revisao.png') })
  await avancar('Aprove ou rejeite com atenção')
  await avancar('Confira o resultado no mapa')
  await page.getByRole('button', { name: 'Concluir guia', exact: true }).click()
  await expect(page.getByRole('heading', { name: registro.titulo })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: /Publicar a foto/ })).toBeChecked()
  await expect(page.getByRole('button', { name: 'Aprovar', exact: true })).toBeVisible()
  expect(decisoes).toEqual([])
  const resultado = await registro.autor.banco.from('registros_campo').select('status').eq('id', registro.id).single()
  expect(resultado.error).toBeNull()
  expect(resultado.data?.status).toBe('pendente')
})

test('ativa convite com sessão real e permite entrar novamente com a senha escolhida', async ({ page }) => {
  const email = 'convite-' + randomUUID() + '@example.invalid'
  const convite = await admin.auth.admin.generateLink({ type: 'invite', email })
  expect(convite.error).toBeNull()
  const id = convite.data.user!.id
  expect(id).toMatch(/^[a-f0-9-]{36}$/)
  execFileSync('docker', ['exec', 'supabase_db_mapa-unesp', 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1',
    '-c', "insert into app_privado.revisores(usuario_id) values ('" + id + "');"], { stdio: 'ignore' })
  // O link é validado pelo Auth local, sem enviar e-mail ou imprimir tokens.
  const retorno = await fetch(convite.data.properties!.action_link, { redirect: 'manual' })
  expect(retorno.status).toBe(303)
  const hash = new URL(retorno.headers.get('location')!).hash
  expect(hash).toContain('type=invite')
  await simularTiles(page, false, true)
  await page.goto('/' + hash)
  await expect(page.getByRole('heading', { name: 'Definir senha de revisão' })).toBeVisible()
  expect(await page.evaluate(() => window.location.hash)).not.toContain('access_token')
  const senha = randomUUID()
  await page.getByLabel('Nova senha', { exact: true }).fill(senha)
  await page.getByLabel('Repetir senha', { exact: true }).fill('outra-senha-sintetica')
  await page.getByRole('button', { name: 'Definir senha', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('As senhas precisam ser iguais')
  await page.getByLabel('Repetir senha', { exact: true }).fill(senha)
  await page.getByRole('button', { name: 'Definir senha', exact: true }).click()
  await expect(page.getByText('Equipe revisora', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Sair da revisão' }).click()
  await page.getByLabel('E-mail', { exact: true }).fill(email)
  await page.getByLabel('Senha', { exact: true }).fill(senha)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByText('Equipe revisora', { exact: true })).toBeVisible()
})

test('convite sem sessão válida não autoriza acesso ou definição de senha', async ({ page }) => {
  await simularTiles(page)
  await page.goto('/#type=invite')
  await expect(page.getByRole('heading', { name: 'Convite indisponível' })).toBeVisible()
  await expect(page.getByLabel('Nova senha', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Entrar com senha' }).click()
  await expect(page.getByRole('heading', { name: 'Entrar na revisão' })).toBeVisible()
})

test('aprova com foto, publica na camada correta e protege a autoria em outra sessão', async ({ page, browser }) => {
  test.setTimeout(60000)
  const registro = await criarRegistro()
  const revisora = await conta(true)
  const visita = await browser.newContext()
  const mapa = await visita.newPage()
  await simularTiles(mapa, false, true)
  await mapa.goto('/')
  await mapa.getByRole('combobox', { name: 'Buscar no mapa' }).fill(registro.titulo)
  await expect(mapa.getByRole('option', { name: new RegExp(registro.id) })).toHaveCount(0)
  const antes = await publico().from('pontos_publicados').select('*').eq('id', registro.id)
  expect(antes.data).toEqual([])

  await entrar(page, revisora)
  await page.getByRole('searchbox', { name: 'Buscar registros na fila' }).fill(registro.titulo)
  await page.getByRole('button', { name: new RegExp(registro.id) }).click()
  await expect(page.getByText('Nome privado de teste', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Ver foto do local' }).click()
  await expect(page.getByRole('img', { name: 'Foto do local' })).toBeVisible()
  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(scan.violations).toEqual([])
  const permitir = page.getByRole('checkbox', { name: 'Publicar a foto junto ao ponto' })
  await expect(permitir).not.toBeChecked()
  await permitir.check()
  // A decisão chega ao banco, mas sua resposta não chega ao navegador.
  await page.route('**/rest/v1/rpc/revisar_registro', async (route) => { await route.fetch(); await route.abort('failed') }, { times: 1 })
  await page.getByRole('button', { name: 'Aprovar', exact: true }).click()
  await page.getByRole('button', { name: 'Confirmar aprovação' }).click()
  await expect(page.getByText('Registro aprovado e disponível no mapa.')).toBeVisible()

  await mapa.bringToFront()
  await mapa.reload()
  await mapa.getByRole('combobox', { name: 'Buscar no mapa' }).fill(registro.titulo)
  await mapa.getByRole('option', { name: new RegExp(registro.id) }).click()
  await expect(mapa.getByRole('heading', { name: registro.titulo })).toBeVisible()
  await expect(mapa.getByText('Contribuição de campo aprovada')).toBeVisible()
  const expandir = mapa.getByRole('button', { name: 'Expandir detalhes' })
  if (await expandir.isVisible()) await expandir.click()
  await expect(mapa.getByText('Nome privado de teste')).toHaveCount(0)
  await mapa.getByRole('button', { name: 'Ver foto do local' }).click()
  await expect(mapa.getByRole('img', { name: 'Foto do local' })).toBeVisible()
  await mapa.getByRole('button', { name: 'Camadas', exact: true }).click()
  const camada = mapa.getByRole('checkbox', { name: 'Assistência social', exact: true })
  await camada.uncheck()
  await expect(mapa.getByRole('button', { name: registro.titulo, exact: true })).toHaveCount(0)
  await camada.check()
  await expect(mapa.getByRole('button', { name: registro.titulo, exact: true })).toBeAttached()
  const resposta = await publico().from('pontos_publicados').select('*').eq('id', registro.id)
  expect(resposta.data).toHaveLength(1)
  expect(resposta.data![0]).not.toHaveProperty('nome_autor')
  expect(resposta.data![0]).not.toHaveProperty('autor_id')
  await visita.close()
})

test('aprova com foto restrita e rejeita sem publicar o registro', async ({ page }) => {
  const revisora = await conta(true)
  await entrar(page, revisora)
  for (const decisao of ['aprovar', 'rejeitar']) {
    const registro = await criarRegistro()
    await page.getByRole('searchbox', { name: 'Buscar registros na fila' }).fill(registro.titulo)
    await page.getByRole('button', { name: new RegExp(registro.id) }).click()
    await page.getByRole('button', { name: decisao === 'aprovar' ? 'Aprovar' : 'Rejeitar', exact: true }).click()
    await page.getByRole('button', { name: decisao === 'aprovar' ? 'Confirmar aprovação' : 'Confirmar rejeição' }).click()
    await expect(page.getByText(decisao === 'aprovar' ? 'Registro aprovado e disponível no mapa.' : 'Registro rejeitado.', { exact: true })).toBeVisible()
    const publicoRegistro = await publico().from('pontos_publicados').select('*').eq('id', registro.id)
    expect(publicoRegistro.data).toHaveLength(decisao === 'aprovar' ? 1 : 0)
    if (decisao === 'aprovar') expect(publicoRegistro.data![0].foto_caminho).toBeNull()
    expect((await publico().storage.from('fotos-campo').download(registro.id + '/foto.jpg')).error).toBeTruthy()
  }
})

test('recusa conta comum e recupera erro e estado vazio da fila', async ({ page }) => {
  const comum = await conta()
  await entrar(page, comum)
  await expect(page.getByRole('heading', { name: 'Acesso restrito' })).toBeVisible()
  expect((await comum.banco.rpc('revisar_registro', { registro_id: randomUUID(), decisao: 'aprovado', exibir_foto: false })).error).toBeTruthy()
  await page.getByRole('button', { name: 'Usar outra conta' }).click()
  const revisora = await conta(true)
  await page.getByLabel('E-mail', { exact: true }).fill(revisora.email)
  await page.getByLabel('Senha', { exact: true }).fill(revisora.password)
  await page.route('**/rest/v1/registros_campo?**', (route) => route.fulfill({ status: 403, body: '{}' }))
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Não foi possível carregar a fila')
  await page.unroute('**/rest/v1/registros_campo?**')
  await page.getByRole('searchbox', { name: 'Buscar registros na fila' }).fill('nada-' + randomUUID())
  await page.getByRole('button', { name: 'Atualizar fila' }).click()
  await expect(page.getByText('Nenhum registro encontrado.')).toBeVisible()
  await page.getByRole('button', { name: 'Sair da revisão' }).click()
  await expect(page.getByRole('heading', { name: 'Entrar na revisão' })).toBeVisible()
})
