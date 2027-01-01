import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import { exportarLocal, prepararLocal, restaurarLocal, verificar } from './backup.mjs'

const raiz = fileURLToPath(new URL('../../', import.meta.url))
const cli = path.join(raiz, 'node_modules/supabase/dist/supabase.js')
const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAACAAIDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAL/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAwT/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCgBon/2Q==', 'base64')
const opcoes = { auth: { persistSession: false, autoRefreshToken: false } }
function sucesso(resposta) { assert.equal(resposta.error, null); return resposta.data }

test('recupera o backup com fotos e permissões em outro Supabase e recusa sobrescrever o destino', { timeout: 300000 }, async () => {
  const status = JSON.parse(execFileSync(process.execPath, [cli, 'status', '-o', 'json'], { cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))
  assert.equal(new URL(status.API_URL).origin, 'http://127.0.0.1:54321')
  const admin = createClient(status.API_URL, status.SERVICE_ROLE_KEY, opcoes)
  const autor = createClient(status.API_URL, status.ANON_KEY, opcoes)
  sucesso(await autor.auth.signInAnonymously())
  const email = 'backup-' + randomUUID() + '@example.invalid'
  const password = randomUUID()
  const usuario = sucesso(await admin.auth.admin.createUser({ email, password, email_confirm: true })).user
  execFileSync('docker', ['exec', 'supabase_db_mapa-unesp', 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1',
    '-c', "insert into app_privado.revisores values ('" + usuario.id + "');"], { stdio: 'ignore' })
  const revisao = createClient(status.API_URL, status.ANON_KEY, opcoes)
  sucesso(await revisao.auth.signInWithPassword({ email, password }))
  for (const estado of ['pendente', 'publica', 'privada', 'rejeitado']) {
    const id = randomUUID()
    sucesso(await autor.from('registros_campo').insert({ id, nome_autor: 'Autoria sintética do backup', titulo: 'Ensaio de recuperação ' + estado,
      categoria: 'Educação', observacao: 'Registro sintético de restauração.', latitude: -22.31, longitude: -49.1, origem: 'turma' }))
    sucesso(await autor.storage.from('fotos-campo').upload(id + '/foto.jpg', jpeg, { contentType: 'image/jpeg' }))
    sucesso(await autor.rpc('enviar_registro', { registro_id: id, com_foto: true }))
    if (estado !== 'pendente') sucesso(await revisao.rpc('revisar_registro', { registro_id: id, decisao: estado === 'rejeitado' ? 'rejeitado' : 'aprovado', exibir_foto: estado === 'publica' }))
  }
  const base = path.join(raiz, 'backups', 'teste-recuperacao-' + randomUUID())
  const pacote = path.join(base, 'pacote')
  const ambiente = path.join(base, 'ambiente')
  const exportado = await exportarLocal(pacote)
  assert.ok(exportado.fotos >= 4)
  await prepararLocal(ambiente, pacote)
  try {
    const resultado = await restaurarLocal(pacote, ambiente)
    assert.equal(resultado.concluido, true)
    assert.equal(resultado.registros, exportado.registros)
    assert.equal(resultado.fotos, exportado.fotos)
    assert.equal(resultado.credenciaisOriginaisImportadas, false)
    assert.equal(resultado.permissoesPreservadas, true)
    const { dados } = await verificar(pacote)
    assert.ok(dados.registros.some((r) => r.status === 'pendente'))
    assert.ok(dados.registros.some((r) => r.status === 'rejeitado'))
    assert.ok(dados.registros.some((r) => r.status === 'aprovado' && r.publicar_foto))
    assert.ok(dados.registros.some((r) => r.status === 'aprovado' && !r.publicar_foto && r.foto_caminho))
    await assert.rejects(restaurarLocal(pacote, ambiente), /não está vazio/)
    console.log('Ensaio sintético:', JSON.stringify(resultado))
  } finally {
    // Somente os contêineres deste projeto local descartável, criado pelo teste.
    const config = JSON.parse(await fs.readFile(path.join(ambiente, 'supabase/config.jsonc'), 'utf8'))
    assert.equal(config.project_id, 'mapa-unesp-restauracao')
    execFileSync(process.execPath, [cli, 'stop', '--no-backup', '--workdir', ambiente], { stdio: 'ignore', timeout: 120000 })
  }
})
