import { describe, expect, it } from 'vitest'
import sample from '../dados/etapa-1/amostra-bauru.geojson?raw'
import index from '../dados/etapa-1/amostra-busca-bauru.json'

describe('dados de referência da aplicação', () => {
  const features = JSON.parse(sample).features as { id: string; geometry: { type: string } }[]

  it('inclui pontos, linhas e áreas na amostra', () => {
    expect(new Set(features.map((feature) => feature.geometry.type))).toEqual(
      new Set(['Point', 'LineString', 'Polygon']),
    )
  })

  it('liga referências do índice à feição correspondente', () => {
    const ids = new Set(features.map((feature) => feature.id))
    for (const entry of index.entradas) {
      if (entry.feicao_id) expect(ids.has(entry.feicao_id)).toBe(true)
    }
    expect(index.entradas.some((entry) => entry.dentro_recorte_prancha)).toBe(true)
    expect(index.entradas.some((entry) => !entry.dentro_recorte_prancha)).toBe(true)
  })
})
