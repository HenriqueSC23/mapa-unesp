import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'
import { conferirDestino, empacotar, lerDados, verificar } from './backup.mjs'

const raiz = fileURLToPath(new URL('../../', import.meta.url))
async function exemplo() {
  const id = randomUUID()
  const autor = randomUUID()
  const migracoes = (await fs.readdir(path.join(raiz, 'supabase/migrations'))).filter((nome) => /^\d{14}_.+\.sql$/.test(nome)).sort().map((nome) => nome.split('_')[0])
  return { formato: 'mapa-unesp', versao: 1, migracoes,
    usuarios: [{ id: autor, email: null, anonimo: true }], revisores: [],
    registros: [{ id, autor_id: autor, revisor_id: null, status: 'pendente', foto_caminho: id + '/foto.jpg' }],
    publicados: [], bucket: { id: 'fotos-campo', publico: false, limite: 500000, tipos: ['image/jpeg'] },
    objetos: [{ caminho: id + '/foto.jpg', tamanho: 4, tipo: 'image/jpeg' }] }
}

test('lê a exportação CSV do editor sem perder aspas, acentos ou quebras de linha', async () => {
  const dados = await exemplo()
  dados.registros[0].observacao = 'Praça "da turma"\nSegunda linha, São Paulo.'
  const json = JSON.stringify(dados)
  assert.deepEqual(lerDados('\uFEFFbackup\r\n"' + json.replaceAll('"', '""') + '"\r\n'), dados)
  assert.deepEqual(lerDados(JSON.stringify([{ backup: dados }])), dados)
})

test('recusa inventário fora da pasta, vínculos ausentes e credenciais na exportação', async () => {
  const dados = await exemplo()
  assert.throws(() => lerDados(JSON.stringify({ ...dados, objetos: [{ ...dados.objetos[0], caminho: '../foto.jpg' }] })), /Caminho/)
  assert.throws(() => lerDados(JSON.stringify({ ...dados, usuarios: [] })), /Vínculo/)
  assert.throws(() => lerDados(JSON.stringify({ ...dados, usuarios: [{ ...dados.usuarios[0], encrypted_password: 'credencial-sintetica' }] })), /credenciais/)
  assert.throws(() => lerDados(JSON.stringify({ ...dados, objetos: [] })), /Foto referenciada/)
})

test('detecta foto ausente, corrupção e retirada de foto do manifesto antes da restauração', async () => {
  const dados = await exemplo()
  const base = path.join(raiz, 'backups', 'integridade-' + randomUUID())
  const fotos = path.join(base, 'entrada')
  await fs.mkdir(fotos, { recursive: true })
  await assert.rejects(empacotar(dados, fotos, path.join(base, 'incompleto')), /ENOENT/)
  const arquivo = path.join(fotos, dados.objetos[0].caminho)
  await fs.mkdir(path.dirname(arquivo), { recursive: true })
  await fs.writeFile(arquivo, Buffer.from([255, 216, 255, 217]))
  const pacote = path.join(base, 'pacote')
  await empacotar(dados, fotos, pacote)
  assert.equal((await verificar(pacote)).dados.registros.length, 1)
  const recuperada = path.join(pacote, 'fotos', dados.objetos[0].caminho)
  await fs.writeFile(recuperada, Buffer.from([0, 0, 0, 0]))
  await assert.rejects(verificar(pacote), /Integridade/)
  await fs.writeFile(recuperada, Buffer.from([255, 216, 255, 217]))
  const manifesto = JSON.parse(await fs.readFile(path.join(pacote, 'manifesto.json'), 'utf8'))
  manifesto.arquivos = manifesto.arquivos.filter((item) => !item.caminho.startsWith('fotos/'))
  await fs.writeFile(path.join(pacote, 'manifesto.json'), JSON.stringify(manifesto))
  await assert.rejects(verificar(pacote), /Foto ausente/)
})

test('recusa produção, desenvolvimento regular e portas diferentes como destino de restauração', () => {
  const status = { API_URL: 'http://127.0.0.1:55321', DB_URL: 'postgresql://postgres:postgres@127.0.0.1:55322/postgres' }
  assert.doesNotThrow(() => conferirDestino({ project_id: 'mapa-unesp-restauracao' }, status))
  assert.throws(() => conferirDestino({ project_id: 'mapa-unesp' }, status), /descartável/)
  assert.throws(() => conferirDestino({ project_id: 'mapa-unesp-restauracao' }, { ...status, API_URL: 'https://kokywmstyzmnphkyzkit.supabase.co' }), /remoto/)
  assert.throws(() => conferirDestino({ project_id: 'mapa-unesp-restauracao' }, { ...status, DB_URL: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres' }), /portas/)
})
