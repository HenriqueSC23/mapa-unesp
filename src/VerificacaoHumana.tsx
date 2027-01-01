import { useEffect, useRef, useState } from 'react'

type Turnstile = {
  render: (elemento: HTMLElement, opcoes: {
    sitekey: string
    callback: (token: string) => void
    'expired-callback': () => void
    'error-callback': () => void
    theme: 'light'
    size: 'compact'
    language: string
  }) => string
  remove: (id: string) => void
}

declare global { interface Window { turnstile?: Turnstile } }

export const chaveTurnstile = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
let carregamento: Promise<Turnstile> | undefined

function carregar() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (!carregamento) {
    carregamento = new Promise<Turnstile>((resolve, reject) => {
      const script = document.createElement('script')
      const falhar = () => {
        clearTimeout(timer)
        script.remove()
        carregamento = undefined
        reject(new Error('Verificação indisponível.'))
      }
      const timer = setTimeout(falhar, 15000)
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      script.onerror = falhar
      script.onload = () => {
        clearTimeout(timer)
        if (window.turnstile) resolve(window.turnstile)
        else falhar()
      }
      document.head.append(script)
    })
  }
  return carregamento
}

export default function VerificacaoHumana({ onToken }: { onToken: (token: string) => void }) {
  const elemento = useRef<HTMLDivElement>(null)
  const [erro, setErro] = useState(false)
  const [aguardando, setAguardando] = useState(true)
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    if (!chaveTurnstile) return
    let ativo = true
    let api: Turnstile | undefined
    let id: string | undefined
    // Também oferece recuperação quando o script carrega e o widget fica vazio.
    const limite = window.setTimeout(() => falhar(), 20_000)
    const falhar = () => {
      window.clearTimeout(limite)
      if (ativo) { onToken(''); setErro(true); setAguardando(false) }
    }
    void carregar().then((servico) => {
      if (!ativo || !elemento.current) return
      api = servico
      id = api.render(elemento.current, {
        sitekey: chaveTurnstile,
        callback: (token) => {
          window.clearTimeout(limite)
          if (ativo) { onToken(token); setErro(false); setAguardando(false) }
        },
        'expired-callback': () => { if (ativo) onToken('') },
        'error-callback': falhar,
        theme: 'light', size: 'compact', language: 'pt-br',
      })
    }).catch(falhar)
    return () => { ativo = false; window.clearTimeout(limite); if (id) api?.remove(id) }
  }, [onToken, tentativa])

  if (!chaveTurnstile) return null
  return <div className="human-verification">
    <p className="field-help">Verificação de segurança</p>
    <div ref={elemento} />
    {aguardando && <p className="field-help" role="status">Aguardando verificação de segurança…</p>}
    {erro && <>
      <p className="field-error" role="alert">Não foi possível concluir a verificação. Confira sua conexão e tente novamente.</p>
      <button type="button" className="text-button" onClick={() => { setErro(false); setAguardando(true); onToken(''); setTentativa((valor) => valor + 1) }}>Recarregar verificação</button>
    </>}
  </div>
}
