import type { Feature, FeatureCollection, Geometry } from 'geojson'
import sampleFeatures from '../../dados/etapa-1/amostra-bauru.geojson?raw'
import samplePlaces from '../../dados/etapa-1/amostra-busca-bauru.json?raw'
import type { RegistroPublicado } from './registros'

export const camadas = [
  { nome: 'Habitação', cor: '#96632a', simbolo: 'area' },
  { nome: 'Educação', cor: '#3c6092', simbolo: 'ponto' },
  { nome: 'Saúde', cor: '#993e49', simbolo: 'ponto' },
  { nome: 'Espaços públicos', cor: '#416d46', simbolo: 'area' },
  { nome: 'Hidrografia', cor: '#2a6680', simbolo: 'linha' },
  { nome: 'Sistema viário', cor: '#78454e', simbolo: 'linha' },
  { nome: 'Assistência social', cor: '#76557a', simbolo: 'ponto' },
  { nome: 'Espaços religiosos e comunitários', cor: '#6b5a83', simbolo: 'ponto' },
  { nome: 'Áreas ambientais', cor: '#42654e', simbolo: 'area' },
  { nome: 'Problemas identificados pelos moradores', cor: '#9a4435', simbolo: 'ponto' },
  { nome: 'Propostas de intervenção dos moradores', cor: '#426d63', simbolo: 'ponto' },
] as const

export type Categoria = (typeof camadas)[number]['nome']
export type Coordenadas = [longitude: number, latitude: number]
export type Fonte = { nome: string; url: string }
export type Propriedades = {
  nome: string
  categoria: Categoria
  subcategoria: string
  precisao: string
  status_validacao: string
  dentro_recorte_prancha: boolean
  fontes: Fonte[]
  endereco?: string
  escopo_geometria?: string
  numero_prancha?: number
  ano_implantacao?: number
  programa?: string
  registro_campo?: RegistroPublicado
}
export type Feicao = Feature<Geometry, Propriedades> & { id: string }
export type Lugar = {
  id: string
  nome: string
  tipo: string
  coordenadas: Coordenadas
  termos_alternativos?: string[]
  dentro_recorte_prancha?: boolean
  feicao_id?: string
  fontes?: Fonte[]
}
export type FiltrosHabitacao = { decada: string; programa: string }

export const feicoes = (JSON.parse(sampleFeatures) as FeatureCollection<Geometry, Propriedades>).features as Feicao[]
export const feicoesPorId = new Map(feicoes.map((feicao) => [feicao.id, feicao]))
export const lugaresDaPrancha = (JSON.parse(samplePlaces) as { entradas: Lugar[] }).entradas
export const contagemPorCamada = new Map(camadas.map(({ nome }) => [
  nome,
  feicoes.filter(({ properties }) => properties.categoria === nome).length,
]))
export const camadasIniciais = camadas.filter(({ nome }) => contagemPorCamada.get(nome)).map(({ nome }) => nome)

export const limitesDaVista: [[number, number], [number, number]] = [
  [-22.352, -49.142], [-22.287, -49.037],
]
export const limitesDaPrancha: [[number, number], [number, number]] = [
  [-22.337869, -49.139197], [-22.294355, -49.072132],
]
export const coresPorDecada: Record<string, string> = {
  '1960': '#a54861', '1970': '#a35427', '1980': '#946328',
  '1990': '#ad6441', '2000': '#78518f', '2010': '#9a5073',
}

export function obterDecada(ano: number | undefined) {
  return ano ? String(Math.floor(ano / 10) * 10) : ''
}

export function camadaDe(categoria: Categoria) {
  return camadas.find(({ nome }) => nome === categoria) ?? camadas[0]
}

export function exibirFeicao(feicao: Feicao, visiveis: ReadonlySet<Categoria>, filtros: FiltrosHabitacao) {
  const item = feicao.properties
  if (!visiveis.has(item.categoria)) return false
  if (item.categoria !== 'Habitação') return true
  return (!filtros.decada || filtros.decada === obterDecada(item.ano_implantacao)) &&
    (!filtros.programa || filtros.programa === item.programa)
}

export function normalizarBusca(consulta: string) {
  return consulta.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').replace(/\bav\b/g, 'avenida').trim()
}

export function prepararBusca(lugares: Lugar[]) {
  const nomes = new Set<string>()
  return lugares.flatMap((lugar) => {
    const nome = normalizarBusca(lugar.nome)
    const chave = lugar.id.startsWith('campo-') ? lugar.id : nome
    if (nomes.has(chave)) return []
    nomes.add(chave)
    return [{ lugar, nome, alternativas: (lugar.termos_alternativos ?? []).map(normalizarBusca) }]
  })
}

export function buscarLugares(indice: ReturnType<typeof prepararBusca>, texto: string, limite = 9) {
  const consulta = normalizarBusca(texto)
  if (!consulta) return []

  const palavras = consulta.split(' ')
  return indice.flatMap(({ lugar, nome, alternativas }) => {
    const termos = [nome, ...alternativas]
    if (termos.includes(consulta)) return [{ lugar, relevancia: 0 }]
    if (termos.some((termo) => termo.startsWith(consulta))) return [{ lugar, relevancia: 1 }]
    if (termos.some((termo) => palavras.every((palavra) => termo.includes(palavra)))) {
      return [{ lugar, relevancia: 2 }]
    }
    return []
  }).sort((a, b) => a.relevancia - b.relevancia)
    .slice(0, limite).map(({ lugar }) => lugar)
}

let carregamento: Promise<Lugar[]> | undefined

export function carregarIndiceUrbano() {
  carregamento ??= import('../../dados/consulta/indice-urbano-bauru.json?raw')
    .then(({ default: raw }) => (JSON.parse(raw) as { entradas: Lugar[] }).entradas)
    .catch((error: unknown) => {
      carregamento = undefined
      throw error
    })
  return carregamento
}

export function linkDaFonte(fonte: Fonte) {
  if (fonte.url.startsWith('https://')) return fonte.url
  return 'https://github.com/HenriqueSC23/mapa-unesp/blob/main/' + fonte.url.replace(/^\.\.\/\.\.\//, '')
}

export const gavetaCompacta = 0.35
export const gavetaExpandida = 0.65
