import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { dadosRegistro } from './regras'

let cliente: SupabaseClient | undefined
export function clienteCadastro() {
  if (cliente) return cliente
  const url = import.meta.env.VITE_SUPABASE_URL
  const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !chave) throw new Error('O envio ainda não está disponível. Tente novamente mais tarde.')
  const endereco = new URL(url)
  // O celular na mesma rede deve acessar o computador que serve a prévia.
  if (['127.0.0.1', 'localhost'].includes(endereco.hostname) &&
      !['127.0.0.1', 'localhost'].includes(window.location.hostname)) {
    endereco.hostname = window.location.hostname
  }
  cliente = createClient(endereco.href, chave, {
    auth: { detectSessionInUrl: false },
    global: {
      fetch: (input, init) => fetch(input, {
        ...init, signal: init?.signal
          ? AbortSignal.any([init.signal, AbortSignal.timeout(15_000)])
          : AbortSignal.timeout(15_000),
      }),
    },
  })
  return cliente
}

export async function enviarRegistro(
  banco: SupabaseClient, id: string, dados: ReturnType<typeof dadosRegistro>,
  foto: Blob | null, progresso: (texto: string) => void,
) {
  progresso('Conectando para enviar…')
  const sessao = await banco.auth.getSession()
  if (sessao.error) throw sessao.error
  if (!sessao.data.session) {
    const acesso = await banco.auth.signInAnonymously()
    if (acesso.error) throw acesso.error
  }
  // O mesmo UUID permite recuperar uma resposta perdida após a gravação.
  const existente = await banco.from('registros_campo').select('status').eq('id', id).maybeSingle()
  if (existente.error) throw existente.error
  if (existente.data && existente.data.status !== 'rascunho') return
  if (!existente.data) {
    progresso('Salvando registro…')
    const criacao = await banco.from('registros_campo').insert({ id, ...dados })
    if (criacao.error) throw criacao.error
  }
  if (foto) {
    progresso('Enviando foto…')
    const storage = banco.storage.from('fotos-campo')
    const caminho = id + '/foto.jpg'
    const envio = await storage.upload(caminho, await foto.arrayBuffer(), { contentType: 'image/jpeg', upsert: false })
    if (envio.error) {
      // Um upload concluído pode ter perdido a resposta. Só aceitar o mesmo arquivo.
      const anterior = await storage.download(caminho)
      if (anterior.error || !anterior.data) throw envio.error
      const a = new Uint8Array(await anterior.data.arrayBuffer())
      const b = new Uint8Array(await foto.arrayBuffer())
      if (a.length !== b.length || !a.every((byte, i) => byte === b[i])) throw envio.error
    }
  }
  progresso('Enviando para revisão…')
  const envio = await banco.rpc('enviar_registro', { registro_id: id, com_foto: Boolean(foto) })
  if (envio.error) throw envio.error
  if (!['pendente', 'aprovado', 'rejeitado'].includes(envio.data as string)) throw new Error('Envio não confirmado.')
}
