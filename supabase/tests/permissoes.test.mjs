import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHmac, randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { createClient } from '@supabase/supabase-js'

const cli = 'node_modules/supabase/dist/supabase.js'
const ambiente = JSON.parse(execFileSync(process.execPath, [cli, 'status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))
const url = ambiente.API_URL
assert.equal(new URL(url).hostname, '127.0.0.1', 'Execute somente contra o Supabase local')
const chavePublica = ambiente.ANON_KEY ?? ambiente.PUBLISHABLE_KEY
const chaveAdmin = ambiente.SERVICE_ROLE_KEY ?? ambiente.SECRET_KEY
const opcoes = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
const criarCliente = () => createClient(url, chavePublica, opcoes)
const admin = createClient(url, chaveAdmin, opcoes)
const visitante = criarCliente()
const bucket = 'fotos-campo'
const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAACAAIDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAL/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAwT/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCgBon/2Q==', 'base64')

function sucesso(resultado) {
  assert.equal(resultado.error, null, resultado.error?.message)
  return resultado.data
}

function negado(resultado) {
  assert.ok(resultado.error, 'A operação deveria ser recusada')
}

async function participante() {
  const cliente = criarCliente()
  const { user } = sucesso(await cliente.auth.signInAnonymously())
  assert.equal(user.is_anonymous, true)
  return { cliente, id: user.id }
}

async function contaPermanente() {
  const email = `teste-${randomUUID()}@example.invalid`
  const password = randomUUID()
  const { user } = sucesso(await admin.auth.admin.createUser({ email, password, email_confirm: true }))
  const cliente = criarCliente()
  sucesso(await cliente.auth.signInWithPassword({ email, password }))
  return { cliente, id: user.id }
}

function registro(id, titulo = 'Observação sintética de campo') {
  return {
    id, titulo, nome_autor: 'Autoria sintética privada', categoria: 'Educação', subcategoria: 'Escola',
    observacao: 'Observação artificial para teste', origem: 'turma', latitude: -22.32, longitude: -49.09,
  }
}

async function criarRascunho(cliente, id) {
  const dados = sucesso(await cliente.from('registros_campo').insert(registro(id)).select().single())
  assert.equal(dados.status, 'rascunho')
  return dados
}

async function enviar(cliente, id, foto) {
  return sucesso(await cliente.rpc('enviar_registro', { registro_id: id, com_foto: foto }))
}

async function revisar(cliente, id, decisao, exibirFoto) {
  return sucesso(await cliente.rpc('revisar_registro', { registro_id: id, decisao, exibir_foto: exibirFoto }))
}

function tokenExpirado(userId) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const payload = Buffer.from(JSON.stringify({ sub: userId, role: 'authenticated', aud: 'authenticated', exp: 1 })).toString('base64url')
  const corpo = `${header}.${payload}`
  const assinatura = createHmac('sha256', ambiente.JWT_SECRET).update(corpo).digest('base64url')
  return `${corpo}.${assinatura}`
}

test('matriz de permissões via Auth, Data API e Storage locais', async (t) => {
  const alice = await participante()
  const bob = await participante()
  const externa = await contaPermanente()
  const revisora = await contaPermanente()
  // A associação à revisão é definida somente no banco pelo administrador local.
  execFileSync('docker', ['exec', 'supabase_db_mapa-unesp', 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-c',
    `insert into app_privado.revisores (usuario_id) values ('${revisora.id}');`], { stdio: 'ignore' })
  const id = randomUUID()
  const caminho = `${id}/foto.jpg`
  const publico = () => visitante.from('pontos_publicados').select('*').eq('id', id)
  const foto = (cliente, path = caminho) => cliente.storage.from(bucket).download(path)
  const upload = (cliente, path = caminho, dados = jpeg, contentType = 'image/jpeg') =>
    cliente.storage.from(bucket).upload(path, dados, { contentType, upsert: false })

  await t.test('visita pública sem sessão e papéis de revisão', async () => {
    assert.deepEqual(sucesso(await publico()), [])
    negado(await visitante.from('registros_campo').select('*'))
    negado(await visitante.from('registros_campo').insert(registro(id)))
    negado(await visitante.rpc('enviar_registro', { registro_id: id, com_foto: false }))
    assert.equal(sucesso(await alice.cliente.rpc('e_revisor')), false)
    assert.equal(sucesso(await externa.cliente.rpc('e_revisor')), false)
    assert.equal(sucesso(await revisora.cliente.rpc('e_revisor')), true)
    sucesso(await bob.cliente.auth.updateUser({ data: { role: 'revisor' } }))
    assert.equal(sucesso(await bob.cliente.rpc('e_revisor')), false)
  })

  await t.test('cadastro valida campos e separa autoria de outras sessões', async () => {
    negado(await alice.cliente.from('registros_campo').insert({ ...registro(randomUUID()), autor_id: bob.id }))
    negado(await alice.cliente.from('registros_campo').insert({ ...registro(randomUUID()), status: 'aprovado' }))
    negado(await alice.cliente.from('registros_campo').insert({ ...registro(randomUUID()), latitude: 91 }))
    negado(await alice.cliente.from('registros_campo').insert({ ...registro(randomUUID()), titulo: ' ' }))
    negado(await alice.cliente.from('registros_campo').insert({ ...registro(randomUUID()), categoria: 'categoria inexistente' }))
    negado(await alice.cliente.from('registros_campo').insert({ ...registro(randomUUID()), categoria: 'Problemas identificados pelos moradores', observacao: ' ' }))
    const dados = await criarRascunho(alice.cliente, id)
    assert.equal(dados.autor_id, alice.id)
    for (const pessoa of [bob, externa, revisora]) {
      assert.deepEqual(sucesso(await pessoa.cliente.from('registros_campo').select('*').eq('id', id)), [])
    }
    assert.deepEqual(sucesso(await bob.cliente.from('registros_campo').update({ titulo: 'Alterado' }).eq('id', id).select()), [])
    negado(await alice.cliente.from('registros_campo').update({ status: 'aprovado' }).eq('id', id))
    negado(await bob.cliente.rpc('enviar_registro', { registro_id: id, com_foto: false }))
    negado(await alice.cliente.rpc('enviar_registro', { registro_id: id, com_foto: true }))
    assert.deepEqual(sucesso(await publico()), [])
  })

  await t.test('foto privada, tamanho e formato limitados, envio idempotente', async () => {
    negado(await upload(visitante))
    negado(await upload(bob.cliente))
    negado(await upload(alice.cliente, `${id}/outro.jpg`))
    negado(await upload(alice.cliente, caminho, Buffer.from('texto'), 'text/plain'))
    negado(await upload(alice.cliente, caminho, Buffer.alloc(500001), 'image/jpeg'))
    sucesso(await upload(alice.cliente))
    negado(await upload(alice.cliente))
    negado(await alice.cliente.storage.from(bucket).upload(caminho, jpeg, { contentType: 'image/jpeg', upsert: true }))
    negado(await foto(bob.cliente))
    negado(await foto(visitante))
    assert.deepEqual(await Promise.all([enviar(alice.cliente, id, true), enviar(alice.cliente, id, true)]), ['pendente', 'pendente'])
    const pendentes = sucesso(await revisora.cliente.from('registros_campo').select('*').eq('id', id))
    assert.equal(pendentes.length, 1)
    assert.equal(pendentes[0].nome_autor, 'Autoria sintética privada')
    assert.equal(pendentes[0].status, 'pendente')
    assert.deepEqual(sucesso(await publico()), [])
    negado(await foto(bob.cliente))
    negado(await foto(visitante))
    sucesso(await foto(revisora.cliente))
    assert.deepEqual(sucesso(await alice.cliente.from('registros_campo').update({ titulo: 'Outro' }).eq('id', id).select()), [])
  })

  await t.test('sessão vencida e conta comum não conseguem aprovar', async () => {
    for (const pessoa of [alice, bob, externa]) {
      negado(await pessoa.cliente.rpc('revisar_registro', { registro_id: id, decisao: 'aprovado' }))
    }
    const resposta = await fetch(`${url}/rest/v1/rpc/e_revisor`, {
      method: 'POST', headers: { apikey: chavePublica, Authorization: `Bearer ${tokenExpirado(revisora.id)}`, 'Content-Type': 'application/json' }, body: '{}',
    })
    assert.equal(resposta.status, 401)
    assert.match(await resposta.text(), /expired/i)
  })

  await t.test('aprovação publica somente a projeção permitida e foto escolhida', async () => {
    assert.equal(await revisar(revisora.cliente, id, 'aprovado', true), 'aprovado')
    const [ponto] = sucesso(await publico())
    assert.equal(ponto.titulo, registro(id).titulo)
    assert.equal(ponto.foto_caminho, caminho)
    for (const coluna of ['nome_autor', 'autor_id', 'revisor_id', 'status']) assert.equal(coluna in ponto, false)
    negado(await visitante.from('registros_campo').select('*').eq('id', id))
    assert.deepEqual(sucesso(await externa.cliente.from('registros_campo').select('*').eq('id', id)), [])
    assert.deepEqual(sucesso(await visitante.storage.from(bucket).list()), [])
    assert.deepEqual(sucesso(await visitante.storage.from(bucket).list(id)), [])
    const info = sucesso(await visitante.storage.from(bucket).info(caminho))
    assert.equal('owner' in info, false)
    assert.equal('ownerId' in info, false)
    assert.equal('owner_id' in info, false)
    assert.equal(JSON.stringify(info).includes(alice.id), false)
    assert.equal(JSON.stringify(info).includes(registro(id).nome_autor), false)
    negado(await visitante.storage.from(bucket).createSignedUrl(caminho, 60))
    sucesso(await foto(visitante))
    negado(await visitante.from('pontos_publicados').update({ titulo: 'Alterado' }).eq('id', id))
    negado(await revisora.cliente.rpc('revisar_registro', { registro_id: id, decisao: 'rejeitado' }))
  })

  await t.test('foto restrita e registro rejeitado continuam privados; envio sem foto funciona', async () => {
    const outro = randomUUID()
    await criarRascunho(alice.cliente, outro)
    sucesso(await upload(alice.cliente, `${outro}/foto.jpg`))
    assert.equal(await enviar(alice.cliente, outro, true), 'pendente')
    assert.equal(await revisar(revisora.cliente, outro, 'aprovado', false), 'aprovado')
    const oculto = sucesso(await visitante.from('pontos_publicados').select('*').eq('id', outro).single())
    assert.equal(oculto.foto_caminho, null)
    negado(await foto(visitante, `${outro}/foto.jpg`))
    negado(await visitante.storage.from(bucket).info(`${outro}/foto.jpg`))

    const rejeitado = randomUUID()
    await criarRascunho(externa.cliente, rejeitado)
    assert.equal(await enviar(externa.cliente, rejeitado, false), 'pendente')
    assert.equal(await revisar(revisora.cliente, rejeitado, 'rejeitado', false), 'rejeitado')
    assert.deepEqual(sucesso(await visitante.from('pontos_publicados').select('*').eq('id', rejeitado)), [])
  })
})
