import type { Categoria, Coordenadas } from '../mapa/dados'

export const subcategorias: Record<Categoria, string[]> = {
  Habitação: ['Conjunto habitacional'],
  Educação: ['Escola', 'Creche'],
  'Assistência social': ['CRAS'],
  Saúde: ['UBS', 'Unidade de saúde', 'Hospital'],
  'Espaços religiosos e comunitários': ['Igreja', 'Capela', 'Centro comunitário'],
  'Espaços públicos': ['Praça', 'Parque', 'Quadra', 'Área de lazer'],
  Hidrografia: ['Rio', 'Córrego', 'Nascente'],
  'Áreas ambientais': ['Fundo de vale', 'Área verde'],
  'Sistema viário': ['Rua', 'Avenida', 'Ferrovia'],
  'Problemas identificados pelos moradores': ['Ambiental', 'Urbano', 'Infraestrutura'],
  'Propostas de intervenção dos moradores': ['Melhoria urbana', 'Intervenção ambiental', 'Infraestrutura'],
}

export type CamposCadastro = {
  titulo: string
  categoria: Categoria | ''
  subcategoria: string
  observacao: string
  nome_autor: string
  origem: '' | 'turma' | 'morador'
}
export const camposVazios: CamposCadastro = {
  titulo: '', categoria: '', subcategoria: '', observacao: '', nome_autor: '', origem: '',
}
export function novoIdRegistro() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hexadecimal = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return [hexadecimal.slice(0, 8), hexadecimal.slice(8, 12), hexadecimal.slice(12, 16),
    hexadecimal.slice(16, 20), hexadecimal.slice(20)].join('-')
}
export function exigeObservacao(categoria: string) {
  return categoria === 'Problemas identificados pelos moradores' || categoria === 'Propostas de intervenção dos moradores'
}
export function validarCadastro(campos: CamposCadastro) {
  const erros: Partial<Record<keyof CamposCadastro, string>> = {}
  if (!campos.titulo.trim()) erros.titulo = 'Informe o nome do local ou um título.'
  if (campos.titulo.trim().length > 160) erros.titulo = 'Use até 160 caracteres.'
  if (!campos.categoria || !(campos.categoria in subcategorias)) erros.categoria = 'Selecione uma categoria.'
  if (campos.categoria && campos.subcategoria && !subcategorias[campos.categoria]?.includes(campos.subcategoria)) {
    erros.subcategoria = 'Selecione um tipo da categoria escolhida.'
  }
  if (!campos.nome_autor.trim()) erros.nome_autor = 'Informe seu nome para a equipe revisora.'
  if (campos.nome_autor.trim().length > 120) erros.nome_autor = 'Use até 120 caracteres.'
  if (exigeObservacao(campos.categoria) && !campos.observacao.trim()) erros.observacao = 'Descreva o problema ou a proposta.'
  if (campos.observacao.length > 2000) erros.observacao = 'Use até 2.000 caracteres.'
  return erros
}
export function dadosRegistro(campos: CamposCadastro, pino: Coordenadas) {
  return {
    ...campos, titulo: campos.titulo.trim(), nome_autor: campos.nome_autor.trim(),
    subcategoria: campos.subcategoria || null, observacao: campos.observacao.trim() || null,
    origem: campos.origem || null, longitude: pino[0], latitude: pino[1],
  }
}
