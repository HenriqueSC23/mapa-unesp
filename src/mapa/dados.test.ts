import { describe, expect, it } from 'vitest'
import {
  buscarLugares, camadasIniciais, carregarIndiceUrbano, exibirFeicao,
  feicoesPorId, lugaresDaPrancha, prepararBusca,
} from './dados'

const indiceInicial = prepararBusca(lugaresDaPrancha)

describe('busca da cartografia', () => {
  it('aceita acentos, abreviações e o nome alternativo do Bauru XVI', () => {
    expect(buscarLugares(indiceInicial, 'rua sao sebastiao')[0]?.nome).toBe('Rua São Sebastião')
    expect(buscarLugares(indiceInicial, 'Av Nacoes Unidas')[0]?.nome).toBe('Avenida Nações Unidas')
    expect(buscarLugares(indiceInicial, 'bauru xvi')[0]?.feicao_id).toBe('conjunto-edson-francisco-da-silva')
  })

  it('responde às 30 consultas de referência dentro do orçamento local', async () => {
    const indice = prepararBusca([...lugaresDaPrancha, ...await carregarIndiceUrbano()])
    const consultas = Array.from({ length: 30 }, (_, i) => indice[i * 57].lugar.nome)
    const duracoes = consultas.map((nome, i) => {
      const termo = i % 2 ? nome.normalize('NFD').replace(/\p{M}/gu, '') : nome
      const inicio = performance.now()
      expect(buscarLugares(indice, termo).length).toBeGreaterThan(0)
      return performance.now() - inicio
    }).sort((a, b) => a - b)
    const p95 = duracoes[Math.ceil(duracoes.length * 0.95) - 1]
    console.info('Busca local p95:', p95.toFixed(2), 'ms')
    expect(p95).toBeLessThanOrEqual(100)
  })

  it('busca locais da cidade e mantém a referência da amostra quando há duplicata', async () => {
    const indice = prepararBusca([...lugaresDaPrancha, ...await carregarIndiceUrbano()])
    expect(indice.length).toBeGreaterThan(2000)
    expect(buscarLugares(indice, 'Avenida Rodrigues Alves')[0]?.nome).toBe('Avenida Rodrigues Alves')
    expect(buscarLugares(indice, 'Avenida Nacoes Unidas')[0]?.feicao_id).toBe('avenida-nacoes-unidas-trecho-vitoria-regia')
    expect(buscarLugares(indice, 'zaqxwu')).toEqual([])
  })
})

describe('filtros', () => {
  it('restringe década e programa aos conjuntos habitacionais', () => {
    const conjunto = feicoesPorId.get('conjunto-edson-francisco-da-silva')!
    const escola = feicoesPorId.get('escola-salvador-filardi')!
    const visiveis = new Set(camadasIniciais)
    expect(exibirFeicao(conjunto, visiveis, { decada: '1980', programa: 'COHAB' })).toBe(true)
    expect(exibirFeicao(conjunto, visiveis, { decada: '1970', programa: '' })).toBe(false)
    expect(exibirFeicao(conjunto, visiveis, { decada: '', programa: 'MCMV' })).toBe(false)
    expect(exibirFeicao(escola, visiveis, { decada: '', programa: 'MCMV' })).toBe(true)
    visiveis.delete('Educação')
    expect(exibirFeicao(escola, visiveis, { decada: '', programa: '' })).toBe(false)
  })
})
