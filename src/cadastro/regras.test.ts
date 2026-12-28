import { describe, expect, it } from 'vitest'
import { camposVazios, dadosRegistro, novoIdRegistro, validarCadastro } from './regras'

describe('regras do cadastro', () => {
  const valido = { ...camposVazios, titulo: ' Local de teste ', categoria: 'Educação' as const, nome_autor: ' Pessoa sintética ' }
  it('valida campos obrigatórios e observação para problemas e propostas', () => {
    expect(Object.keys(validarCadastro(camposVazios))).toEqual(['titulo', 'categoria', 'nome_autor'])
    expect(validarCadastro(valido)).toEqual({})
    for (const categoria of ['Problemas identificados pelos moradores', 'Propostas de intervenção dos moradores'] as const) {
      expect(validarCadastro({ ...valido, categoria, observacao: ' ' }).observacao).toBeTruthy()
    }
    expect(validarCadastro({ ...valido, subcategoria: 'Hospital' }).subcategoria).toBeTruthy()
  })
  it('prepara coordenadas e campos opcionais para o banco', () => {
    expect(dadosRegistro(valido, [-49.1, -22.3])).toMatchObject({
      titulo: 'Local de teste', nome_autor: 'Pessoa sintética', latitude: -22.3, longitude: -49.1,
      subcategoria: null, observacao: null, origem: null,
    })
    expect(novoIdRegistro()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })
})
