import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { createClient } from '@supabase/supabase-js'

const raiz = fileURLToPath(new URL('../../', import.meta.url))
const cli = path.join(raiz, 'node_modules/supabase/dist/supabase.js')
const nomeEnsaio = 'mapa-unesp-restauracao'
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const foto = /^[0-9a-f-]{36}\/foto\.jpg$/
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const ordenar = (valor) => Array.isArray(valor) ? valor.map(ordenar) : valor && typeof valor === 'object'
  ? Object.fromEntries(Object.keys(valor).sort().map((chave) => [chave, ordenar(valor[chave])])) : valor
const serializar = (valor) => JSON.stringify(ordenar(valor))
const opcoesCliente = { auth: { persistSession: false, autoRefreshToken: false } }
function conferir(condicao, mensagem) { if (!condicao) throw new Error(mensagem) }

export function lerDados(texto) {
  const limpo = texto.replace(/^\uFEFF/, '').trim()
  let dados
  if (limpo.startsWith('{') || limpo.startsWith('[')) {
    dados = JSON.parse(limpo)
    if (Array.isArray(dados)) {
      conferir(dados.length === 1 && 'backup' in dados[0], 'Exporte somente a coluna backup.')
      dados = dados[0].backup
    }
  } else {
    // O SQL Editor exporta uma única coluna CSV com aspas duplicadas.
    const linhas = limpo.replace(/\r\n/g, '\n')
    conferir(/^"?backup"?\n/.test(linhas), 'Cabeçalho CSV inválido.')
    const celula = linhas.slice(linhas.indexOf('\n') + 1).trim()
    conferir(celula.startsWith('"') && celula.endsWith('"'), 'Célula CSV inválida.')
    dados = JSON.parse(celula.slice(1, -1).replace(/""/g, '"'))
  }
  if (typeof dados === 'string') dados = JSON.parse(dados)
  conferir(dados?.formato === 'mapa-unesp' && dados.versao === 1, 'Formato de backup não reconhecido.')
  for (const chave of ['migracoes', 'usuarios', 'revisores', 'registros', 'publicados', 'objetos']) {
    conferir(Array.isArray(dados[chave]), 'Seção obrigatória ausente: ' + chave)
  }
  conferir(dados.bucket?.id === 'fotos-campo' && dados.bucket.publico === false
    && dados.bucket.limite === 500000 && dados.bucket.tipos?.includes('image/jpeg'), 'Configuração do bucket incompatível.')
  const usuarios = new Set(dados.usuarios.map((u) => u.id))
  conferir(usuarios.size === dados.usuarios.length && [...usuarios].every((id) => uuid.test(id)), 'Identificadores de contas inválidos.')
  conferir(dados.usuarios.every((u) => typeof u.anonimo === 'boolean'), 'Tipo de conta ausente da cópia.')
  conferir(dados.usuarios.every((u) => Object.keys(u).every((chave) => ['id', 'email', 'anonimo'].includes(chave))), 'A cópia deve omitir credenciais e sessões.')
  conferir(dados.revisores.every((id) => usuarios.has(id)), 'Vínculo de revisão sem conta referenciada.')
  const ids = new Set()
  for (const registro of dados.registros) {
    conferir(uuid.test(registro.id) && !ids.has(registro.id), 'Registro inválido ou duplicado.')
    ids.add(registro.id)
    conferir(usuarios.has(registro.autor_id) && (!registro.revisor_id || usuarios.has(registro.revisor_id)), 'Vínculo de autoria ou revisão ausente.')
    conferir(['rascunho', 'pendente', 'aprovado', 'rejeitado'].includes(registro.status), 'Situação de registro inválida.')
    conferir(!registro.foto_caminho || registro.foto_caminho === registro.id + '/foto.jpg', 'Caminho de foto inválido.')
  }
  const caminhos = new Set()
  for (const objeto of dados.objetos) {
    conferir(foto.test(objeto.caminho) && uuid.test(objeto.caminho.split('/')[0]) && !caminhos.has(objeto.caminho), 'Caminho de objeto inválido ou duplicado.')
    caminhos.add(objeto.caminho)
    conferir(ids.has(objeto.caminho.split('/')[0]), 'Foto sem registro correspondente.')
    conferir(Number.isInteger(objeto.tamanho) && objeto.tamanho >= 0 && objeto.tamanho <= 500000 && objeto.tipo === 'image/jpeg', 'Inventário de foto inválido.')
  }
  conferir(dados.registros.every((r) => !r.foto_caminho || caminhos.has(r.foto_caminho)), 'Foto referenciada ausente no inventário.')
  return dados
}

async function pastaProtegida(destino) {
  const base = path.resolve(raiz, 'backups')
  const absoluto = path.resolve(destino)
  conferir(absoluto.startsWith(base + path.sep), 'Use uma subpasta de backups/, fora do Git.')
  await fs.mkdir(base, { recursive: true })
  const real = await fs.realpath(base)
  conferir(real === base, 'A pasta backups/ não pode ser um link.')
  let ancestral = absoluto
  for (;;) {
    try {
      const resolvido = await fs.realpath(ancestral)
      conferir(resolvido === base || resolvido.startsWith(base + path.sep), 'Uma pasta intermediária aponta para fora de backups/.')
      break
    } catch (erro) {
      if (erro.code !== 'ENOENT') throw erro
      ancestral = path.dirname(ancestral)
    }
  }
  return absoluto
}

async function lerArquivoDentro(base, relativo) {
  conferir(!path.isAbsolute(relativo) && !relativo.split(/[\\/]/).includes('..'), 'Caminho fora do pacote.')
  const absoluto = path.resolve(base, relativo)
  const real = await fs.realpath(absoluto)
  conferir(real.startsWith(path.resolve(base) + path.sep) && (await fs.stat(real)).isFile(), 'Arquivo fora do pacote.')
  return fs.readFile(real)
}

export async function empacotar(dados, fotos, saida) {
  const destino = await pastaProtegida(saida)
  const arquivos = { 'dados.json': Buffer.from(JSON.stringify(lerDados(JSON.stringify(dados)), null, 2) + '\n') }
  for (const objeto of dados.objetos) {
    const bytes = await lerArquivoDentro(fotos, objeto.caminho)
    conferir(bytes.length === objeto.tamanho, 'Tamanho de foto diferente do inventário.')
    arquivos['fotos/' + objeto.caminho] = bytes
  }
  const migracoes = (await fs.readdir(path.join(raiz, 'supabase/migrations'))).filter((nome) => /^\d{14}_.+\.sql$/.test(nome)).sort()
  conferir(serializar(migracoes.map((nome) => nome.split('_')[0])) === serializar(dados.migracoes), 'Histórico de migrações diferente da cópia do mapa.')
  for (const nome of migracoes) arquivos['migracoes/' + nome] = await fs.readFile(path.join(raiz, 'supabase/migrations', nome))
  // Todas as entradas são conferidas antes de criar o pacote de saída.
  await fs.mkdir(path.dirname(destino), { recursive: true })
  await fs.mkdir(destino)
  const manifesto = { formato: 'mapa-unesp-pacote', versao: 1, arquivos: [] }
  for (const [nome, bytes] of Object.entries(arquivos)) {
    await fs.mkdir(path.dirname(path.join(destino, nome)), { recursive: true })
    await fs.writeFile(path.join(destino, nome), bytes, { mode: 0o600, flag: 'wx' })
    manifesto.arquivos.push({ caminho: nome, tamanho: bytes.length, sha256: hash(bytes) })
  }
  await fs.writeFile(path.join(destino, 'manifesto.json'), JSON.stringify(manifesto, null, 2) + '\n', { mode: 0o600, flag: 'wx' })
  return { registros: dados.registros.length, fotos: dados.objetos.length, contasReferenciadas: dados.usuarios.length }
}

export async function verificar(pasta) {
  const base = await fs.realpath(await pastaProtegida(pasta))
  const manifesto = JSON.parse(await fs.readFile(path.join(base, 'manifesto.json'), 'utf8'))
  conferir(manifesto.formato === 'mapa-unesp-pacote' && manifesto.versao === 1 && Array.isArray(manifesto.arquivos), 'Manifesto inválido.')
  const nomes = new Set()
  for (const arquivo of manifesto.arquivos) {
    conferir(arquivo.caminho === 'dados.json' || /^migracoes\/\d{14}_[a-z0-9_]+\.sql$/.test(arquivo.caminho)
      || (arquivo.caminho.startsWith('fotos/') && foto.test(arquivo.caminho.slice(6))), 'Entrada inesperada no manifesto.')
    conferir(!nomes.has(arquivo.caminho), 'Entrada duplicada no manifesto.')
    nomes.add(arquivo.caminho)
    const bytes = await lerArquivoDentro(base, arquivo.caminho)
    conferir(bytes.length === arquivo.tamanho && hash(bytes) === arquivo.sha256, 'Integridade da cópia não confere.')
  }
  conferir(nomes.has('dados.json'), 'Dados ausentes do manifesto.')
  const dados = lerDados(await fs.readFile(path.join(base, 'dados.json'), 'utf8'))
  conferir(dados.objetos.every((o) => nomes.has('fotos/' + o.caminho)), 'Foto ausente do manifesto.')
  conferir(dados.migracoes.every((v) => [...nomes].some((nome) => nome.startsWith('migracoes/' + v + '_'))), 'Migração ausente do manifesto.')
  return { dados, manifesto, base }
}

export function conferirDestino(config, status) {
  conferir(config.project_id === nomeEnsaio, 'Destino deve ser o projeto descartável de restauração.')
  const api = new URL(status.API_URL)
  const db = new URL(status.DB_URL)
  conferir(api.origin === 'http://127.0.0.1:55321' && db.hostname === '127.0.0.1' && db.port === '55322', 'Destino remoto ou portas não reservadas para o ensaio.')
}

function comandoCli(args, ambiente) {
  return execFileSync(process.execPath, [cli, ...args, '--workdir', ambiente], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 300000, maxBuffer: 20_000_000 })
}
async function contextoLocal(ambiente, destino = false) {
  const texto = await fs.readFile(path.join(ambiente, 'supabase/config.jsonc'), 'utf8')
  const config = { project_id: texto.match(/"project_id"\s*:\s*"([a-z0-9-]+)"/)?.[1] }
  const status = JSON.parse(comandoCli(['status', '-o', 'json'], ambiente))
  if (destino) conferirDestino(config, status)
  else conferir(new URL(status.API_URL).origin === 'http://127.0.0.1:54321' && config.project_id === 'mapa-unesp', 'A exportação automática aceita somente o ambiente local regular.')
  return { config, status, container: 'supabase_db_' + config.project_id }
}
function sql(contexto, texto) {
  return execFileSync('docker', ['exec', '-i', contexto.container, 'psql', '-U', 'postgres', '-d', 'postgres', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1'],
    { input: texto, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 50_000_000 }).trim()
}
function literal(valor) {
  const separador = '$backup_' + randomUUID().replaceAll('-', '') + '$'
  return separador + JSON.stringify(valor) + separador + '::jsonb'
}
function sucesso(resposta) { if (resposta.error) throw new Error('Operação local não concluída.'); return resposta.data }

export async function prepararLocal(ambiente, pacote) {
  const destino = await pastaProtegida(ambiente)
  const { base, manifesto } = await verificar(pacote)
  await fs.mkdir(path.join(destino, 'supabase/migrations'), { recursive: true })
  const config = { project_id: nomeEnsaio, api: { port: 55321, schemas: ['public'], auto_expose_new_tables: false },
    db: { port: 55322, shadow_port: 55320, major_version: 17, seed: { enabled: false } },
    auth: { site_url: 'http://127.0.0.1:4179', enable_anonymous_sign_ins: true, email: { enable_confirmations: false } },
    studio: { enabled: false, port: 55323 },
    analytics: { enabled: false, port: 55327 }, realtime: { enabled: false }, edge_runtime: { enabled: false } }
  const arquivo = path.join(destino, 'supabase/config.jsonc')
  try { conferir(JSON.parse(await fs.readFile(arquivo, 'utf8')).project_id === nomeEnsaio, 'Configuração existente pertence a outro projeto.') }
  catch (erro) { if (erro.code !== 'ENOENT') throw erro }
  await fs.writeFile(arquivo, JSON.stringify(config, null, 2))
  for (const item of manifesto.arquivos.filter((f) => f.caminho.startsWith('migracoes/'))) {
    await fs.copyFile(path.join(base, item.caminho), path.join(destino, 'supabase/migrations', path.basename(item.caminho)))
  }
  comandoCli(['start', '-x', 'realtime,edge-runtime,logflare,vector,supavisor,imgproxy,studio,postgres-meta,mailpit'], destino)
  return { projeto: nomeEnsaio, api: 'http://127.0.0.1:55321' }
}

export async function exportarLocal(saida) {
  const contexto = await contextoLocal(raiz)
  const dados = lerDados(sql(contexto, await fs.readFile(new URL('./exportar.sql', import.meta.url), 'utf8')))
  const entrada = await pastaProtegida(saida + '-entrada')
  await fs.mkdir(entrada, { recursive: true })
  const admin = createClient(contexto.status.API_URL, contexto.status.SERVICE_ROLE_KEY, opcoesCliente)
  for (const objeto of dados.objetos) {
    const blob = sucesso(await admin.storage.from('fotos-campo').download(objeto.caminho))
    const arquivo = path.join(entrada, objeto.caminho)
    await fs.mkdir(path.dirname(arquivo), { recursive: true })
    await fs.writeFile(arquivo, Buffer.from(await blob.arrayBuffer()), { mode: 0o600 })
  }
  return empacotar(dados, entrada, saida)
}

export async function restaurarLocal(pacote, ambiente) {
  const { dados, manifesto, base } = await verificar(pacote)
  const contexto = await contextoLocal(await pastaProtegida(ambiente), true)
  for (const item of manifesto.arquivos.filter((f) => f.caminho.startsWith('migracoes/'))) {
    const conteudo = await fs.readFile(path.join(ambiente, 'supabase/migrations', path.basename(item.caminho)), 'utf8')
    const original = await fs.readFile(path.join(base, item.caminho), 'utf8')
    conferir(conteudo.replaceAll('\r\n', '\n') === original.replaceAll('\r\n', '\n'), 'Migrações do destino diferentes do pacote.')
  }
  const quantidade = Number(sql(contexto, "select (select count(*) from public.registros_campo) + (select count(*) from app_privado.revisores) + (select count(*) from auth.users) + (select count(*) from storage.objects where bucket_id = 'fotos-campo');"))
  conferir(quantidade === 0, 'Destino não está vazio. Nenhum dado foi substituído.')
  sql(contexto, `begin;
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password, is_anonymous, banned_until)
    select (u->>'id')::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      case when (u->>'anonimo')::boolean then null else u->>'id' || '@restauracao.invalid' end,
      '', (u->>'anonimo')::boolean, 'infinity'::timestamptz from jsonb_array_elements(${literal(dados.usuarios)}) u;
    insert into app_privado.revisores select value::uuid from jsonb_array_elements_text(${literal(dados.revisores)});
    insert into public.registros_campo select * from jsonb_populate_recordset(null::public.registros_campo, ${literal(dados.registros)});
    commit;`)
  const admin = createClient(contexto.status.API_URL, contexto.status.SERVICE_ROLE_KEY, opcoesCliente)
  const visitante = createClient(contexto.status.API_URL, contexto.status.ANON_KEY, opcoesCliente)
  for (const objeto of dados.objetos) {
    const bytes = await lerArquivoDentro(base, 'fotos/' + objeto.caminho)
    sucesso(await admin.storage.from('fotos-campo').upload(objeto.caminho, bytes, { contentType: 'image/jpeg', upsert: false }))
    const recebido = sucesso(await admin.storage.from('fotos-campo').download(objeto.caminho))
    conferir(hash(Buffer.from(await recebido.arrayBuffer())) === hash(bytes), 'Foto recuperada diferente da cópia.')
    const publica = dados.publicados.some((p) => p.foto_caminho === objeto.caminho)
    const acesso = await visitante.storage.from('fotos-campo').download(objeto.caminho)
    conferir(publica ? !acesso.error : Boolean(acesso.error), 'Permissão pública da foto não foi preservada.')
  }
  const recuperados = JSON.parse(sql(contexto, "select coalesce(jsonb_agg(to_jsonb(r) order by r.id), '[]'::jsonb) from public.registros_campo r;"))
  const publicados = JSON.parse(sql(contexto, "select coalesce(jsonb_agg(to_jsonb(p) order by p.id), '[]'::jsonb) from public.pontos_publicados p;"))
  conferir(serializar(recuperados) === serializar(dados.registros), 'Registros recuperados diferentes da cópia.')
  conferir(serializar(publicados) === serializar(dados.publicados), 'Projeção pública diferente da cópia.')
  const revisores = JSON.parse(sql(contexto, "select coalesce(jsonb_agg(usuario_id order by usuario_id), '[]'::jsonb) from app_privado.revisores;"))
  assert.deepEqual(revisores, dados.revisores)
  for (const id of revisores) {
    conferir(sql(contexto, `begin; set local role authenticated;
      set local request.jwt.claims = '{"sub":"${id}","role":"authenticated","is_anonymous":false}';
      select public.e_revisor(); rollback;`) === 't', 'Papel de revisão não recuperado.')
  }
  conferir(Boolean((await visitante.from('registros_campo').select('*')).error), 'Tabela restrita exposta ao visitante.')
  const conta = sucesso(await admin.auth.admin.createUser({ email: 'ensaio-' + randomUUID() + '@example.invalid', password: randomUUID(), email_confirm: true }))
  try {
    const comum = createClient(contexto.status.API_URL, contexto.status.ANON_KEY, opcoesCliente)
    // Link local verificado pelo Auth, sem enviar e-mail ou conservar credencial.
    const link = sucesso(await admin.auth.admin.generateLink({ type: 'magiclink', email: conta.user.email }))
    sucesso(await comum.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: 'magiclink' }))
    assert.deepEqual(sucesso(await comum.from('registros_campo').select('*')), [])
    for (const objeto of dados.objetos.filter((o) => !dados.publicados.some((p) => p.foto_caminho === o.caminho))) {
      conferir(Boolean((await comum.storage.from('fotos-campo').download(objeto.caminho)).error), 'Foto restrita exposta a outra conta.')
    }
    if (dados.registros.length) conferir(Boolean((await comum.rpc('revisar_registro', { registro_id: dados.registros[0].id, decisao: 'aprovado' })).error), 'Conta comum conseguiu revisar.')
  } finally { sucesso(await admin.auth.admin.deleteUser(conta.user.id)) }
  const relatorio = { concluido: true, projeto: nomeEnsaio, registros: recuperados.length,
    fotos: dados.objetos.length, contasReferenciadas: dados.usuarios.length, revisores: revisores.length,
    pontosPublicos: publicados.length, fotosIguais: true, permissoesPreservadas: true, credenciaisOriginaisImportadas: false }
  await fs.writeFile(path.join(ambiente, 'resultado-restauracao.json'), JSON.stringify(relatorio, null, 2) + '\n')
  return relatorio
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { positionals, values } = parseArgs({ allowPositionals: true, options: Object.fromEntries(['dados', 'fotos', 'saida', 'backup', 'ambiente'].map((nome) => [nome, { type: 'string' }])) })
    const comando = positionals[0]
    let resultado
    if (comando === 'empacotar') resultado = await empacotar(lerDados(await fs.readFile(values.dados, 'utf8')), values.fotos, values.saida)
    else if (comando === 'verificar') { const { dados } = await verificar(values.backup); resultado = { integro: true, registros: dados.registros.length, fotos: dados.objetos.length } }
    else if (comando === 'preparar-local') resultado = await prepararLocal(values.ambiente, values.backup)
    else if (comando === 'restaurar-local') resultado = await restaurarLocal(values.backup, values.ambiente)
    else if (comando === 'exportar-local') resultado = await exportarLocal(values.saida)
    else throw new Error('Comando: empacotar, verificar, preparar-local, restaurar-local ou exportar-local.')
    console.log(JSON.stringify(resultado, null, 2))
  } catch (erro) {
    // Erros de processos/SDK podem conter SQL, dados privados ou configuração.
    console.error(erro?.stdout !== undefined || erro?.stderr !== undefined ? 'O serviço local recusou a operação. Confira Docker, portas e esquema.' : erro.message)
    process.exitCode = 1
  }
}
