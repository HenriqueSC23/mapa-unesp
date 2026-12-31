import { expect, test } from 'vitest'
import { tipoAtivacao } from './convite'

test('identifica somente os retornos de convite e recuperação da revisão', () => {
  expect(tipoAtivacao('#access_token=token-sintetico&type=invite')).toBe('invite')
  expect(tipoAtivacao('#type=recovery&access_token=token-sintetico')).toBe('recovery')
  expect(tipoAtivacao('#type=signup')).toBeNull()
  expect(tipoAtivacao('#type=outro')).toBeNull()
  expect(tipoAtivacao('')).toBeNull()
})
