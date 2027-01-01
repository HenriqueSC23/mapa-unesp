import type { EtapaCadastro } from '../cadastro/Cadastro'

export type Percurso = 'consulta' | 'cadastro' | 'revisao'
export type VistaGuia = 'mapa' | 'camadas' | 'legenda' | 'cadastro' | 'cadastro-dados' | 'revisao'
export type ContextoGuia = { cadastro: EtapaCadastro | null; confirmandoSaida: boolean }

const preferencia = 'mapa-unesp-convite-ajuda-v1'

export function mostrarConvite() {
  try { return localStorage.getItem(preferencia) !== 'visto' } catch { return true }
}

export function dispensarConvite() {
  try { localStorage.setItem(preferencia, 'visto') } catch { /* A ajuda funciona sem armazenamento local. */ }
}
