import { describe, expect, it } from 'vitest'
import { feicaoDoRegistro, lugarDaFeicao } from './registros'
import type { RegistroPublicado } from './registros'
import { buscarLugares, exibirFeicao, prepararBusca } from './dados'

const registro: RegistroPublicado = {
  id: 'um-registro', titulo: 'Registro de campo', categoria: 'Saúde', subcategoria: 'UBS',
  origem: 'turma', observacao: 'Observação de campo', latitude: -22.31, longitude: -49.11,
  enviado_em: '2026-12-27T12:00:00Z', foto_caminho: null,
}
describe('contribuições aprovadas no mapa', () => {
  it('preserva origem, posição, categoria e vínculo da ficha', () => {
    const feicao = feicaoDoRegistro(registro)
    const lugar = lugarDaFeicao(feicao)
    expect(feicao.geometry).toEqual({ type: 'Point', coordinates: [-49.11, -22.31] })
    expect(feicao.properties.registro_campo).toEqual(registro)
    expect(feicao.properties.dentro_recorte_prancha).toBe(true)
    expect(lugar.feicao_id).toBe(feicao.id)
    expect(exibirFeicao(feicao, new Set(['Saúde']), { decada: '', programa: '' })).toBe(true)
    expect(exibirFeicao(feicao, new Set(['Educação']), { decada: '', programa: '' })).toBe(false)
  })
  it('localiza contribuições de mesmo título separadamente', () => {
    const lugares = [registro, { ...registro, id: 'outro', longitude: -49.05 }].map(feicaoDoRegistro).map(lugarDaFeicao)
    expect(lugares[1].dentro_recorte_prancha).toBe(false)
    expect(buscarLugares(prepararBusca(lugares), 'Registro de campo')).toHaveLength(2)
  })
})
