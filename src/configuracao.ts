export function configuracaoSupabase() {
  const url = import.meta.env.VITE_SUPABASE_URL
  const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !chave) return null
  const endereco = new URL(url)
  if (['127.0.0.1', 'localhost'].includes(endereco.hostname) &&
      !['127.0.0.1', 'localhost'].includes(window.location.hostname)) {
    endereco.hostname = window.location.hostname
  }
  return { url: endereco.href.replace(/\/$/, ''), chave }
}
