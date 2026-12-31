import { useEffect, useState } from 'react'
import { configuracaoSupabase } from '../configuracao'
import { carregarPublicados } from './registros'
import type { RegistroPublicado } from './registros'

export type EstadoPublicados = 'carregando' | 'pronto' | 'erro' | 'indisponivel'
export function usePublicados() {
  const [registros, setRegistros] = useState<RegistroPublicado[]>([])
  const [estado, setEstado] = useState<EstadoPublicados>('carregando')
  const [revisao, setRevisao] = useState(0)
  useEffect(() => {
    const atualizar = () => { if (document.visibilityState === 'visible') setRevisao((valor) => valor + 1) }
    document.addEventListener('visibilitychange', atualizar)
    return () => document.removeEventListener('visibilitychange', atualizar)
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      if (!configuracaoSupabase()) { setEstado('indisponivel'); return }
      setEstado('carregando')
      carregarPublicados(controller.signal).then((dados) => {
        if (!controller.signal.aborted) { setRegistros(dados); setEstado('pronto') }
      }).catch(() => {
        if (!controller.signal.aborted) setEstado('erro')
      })
    }, revisao === 0 ? 1200 : 0)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [revisao])
  return { registros, estado, atualizar: () => setRevisao((valor) => valor + 1) }
}
