import { criarClienteSupabase } from '../supabase'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { RegistroPublicado } from '../mapa/registros'

export type Situacao = 'pendente' | 'aprovado' | 'rejeitado'
export type RegistroRevisao = Omit<RegistroPublicado, 'enviado_em'> & {
  nome_autor: string
  enviado_em: string
  status: Situacao
  publicar_foto: boolean
}
let cliente: SupabaseClient | undefined
export function clienteRevisao() {
  cliente ??= criarClienteSupabase('mapa-unesp-revisao')
  return cliente
}
export async function carregarFila(situacao: Situacao, consulta: string, pagina: number, sinal: AbortSignal) {
  const banco = clienteRevisao()
  const papel = await banco.rpc('e_revisor')
  if (papel.error || papel.data !== true) throw new Error('Acesso à revisão indisponível. Entre novamente.')
  let query = banco.from('registros_campo')
    .select('id,titulo,categoria,subcategoria,observacao,origem,latitude,longitude,enviado_em,foto_caminho,nome_autor,status,publicar_foto', { count: 'exact' })
    .eq('status', situacao)
  if (consulta.trim()) query = query.ilike('titulo', '%' + consulta.trim().replace(/[\\%_]/g, '\\$&') + '%')
  const resultado = await query.order('enviado_em', { ascending: false }).order('id')
    .range(pagina * 30, pagina * 30 + 29).abortSignal(sinal)
  if (resultado.error) throw resultado.error
  return { registros: resultado.data as RegistroRevisao[], total: resultado.count ?? 0 }
}
export async function revisarRegistro(id: string, decisao: 'aprovado' | 'rejeitado', publicarFoto: boolean) {
  const banco = clienteRevisao()
  const resultado = await banco.rpc('revisar_registro', {
    registro_id: id, decisao, exibir_foto: decisao === 'aprovado' && publicarFoto,
  })
  if (!resultado.error) return
  // Verificar uma decisão concluída cuja resposta tenha se perdido.
  const estado = await banco.from('registros_campo').select('status,publicar_foto').eq('id', id).single()
  if (estado.error || estado.data.status !== decisao ||
      estado.data.publicar_foto !== (decisao === 'aprovado' && publicarFoto)) {
    throw new Error('Não foi possível confirmar a decisão. Atualize a fila e confira o registro antes de tentar novamente.')
  }
}
