import { configuracaoSupabase } from '../configuracao'
import { limitesDaPrancha } from './dados'
import type { Categoria, Feicao, Lugar } from './dados'

export type RegistroPublicado = {
  id: string
  titulo: string
  categoria: Categoria
  subcategoria: string | null
  observacao: string | null
  origem: 'turma' | 'morador' | null
  latitude: number
  longitude: number
  enviado_em: string
  foto_caminho: string | null
}
const camposPublicos = 'id,titulo,categoria,subcategoria,observacao,origem,latitude,longitude,enviado_em,foto_caminho'

export async function carregarPublicados(sinal: AbortSignal) {
  const config = configuracaoSupabase()
  if (!config) return []
  const registros: RegistroPublicado[] = []
  let ultimoId = ''
  for (;;) {
    const parametros = new URLSearchParams({ select: camposPublicos, order: 'id.asc', limit: '500' })
    if (ultimoId) parametros.set('id', 'gt.' + ultimoId)
    const resposta = await fetch(config.url + '/rest/v1/pontos_publicados?' + parametros.toString(), {
      headers: { apikey: config.chave }, cache: 'no-store',
      signal: AbortSignal.any([sinal, AbortSignal.timeout(15000)]),
    })
    if (!resposta.ok) throw new Error('Não foi possível carregar os registros aprovados.')
    const pagina = await resposta.json() as RegistroPublicado[]
    registros.push(...pagina)
    if (pagina.length < 500) return registros
    ultimoId = pagina[pagina.length - 1].id
  }
}

export function feicaoDoRegistro(registro: RegistroPublicado): Feicao {
  const [[sul, oeste], [norte, leste]] = limitesDaPrancha
  const dentro = registro.latitude >= sul && registro.latitude <= norte && registro.longitude >= oeste && registro.longitude <= leste
  return {
    type: 'Feature', id: 'campo-' + registro.id,
    geometry: { type: 'Point', coordinates: [registro.longitude, registro.latitude] },
    properties: {
      nome: registro.titulo, categoria: registro.categoria, subcategoria: registro.subcategoria ?? registro.categoria,
      fontes: [], precisao: 'Posição indicada pela contribuição de campo e conferida pela equipe revisora.',
      status_validacao: 'contribuicao_aprovada', dentro_recorte_prancha: dentro, registro_campo: registro,
    },
  }
}
export function lugarDaFeicao(feicao: Feicao): Lugar {
  if (feicao.geometry.type !== 'Point') throw new Error('O registro de campo precisa ser um ponto.')
  return {
    id: feicao.id, feicao_id: feicao.id, nome: feicao.properties.nome,
    tipo: feicao.properties.subcategoria,
    coordenadas: [feicao.geometry.coordinates[0], feicao.geometry.coordinates[1]],
    dentro_recorte_prancha: feicao.properties.dentro_recorte_prancha,
  }
}
