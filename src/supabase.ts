import { createClient } from '@supabase/supabase-js'
import { configuracaoSupabase } from './configuracao'

export function criarClienteSupabase(storageKey?: string) {
  const config = configuracaoSupabase()
  if (!config) throw new Error('O serviço ainda não está disponível. Tente novamente mais tarde.')
  return createClient(config.url, config.chave, {
    auth: { detectSessionInUrl: storageKey === 'mapa-unesp-revisao', ...(storageKey ? { storageKey } : {}) },
    global: {
      fetch: (input, init) => fetch(input, {
        ...init, signal: init?.signal
          ? AbortSignal.any([init.signal, AbortSignal.timeout(15_000)])
          : AbortSignal.timeout(15_000),
      }),
    },
  })
}
