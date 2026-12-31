import { useEffect, useState } from 'react'
import { Camera, RefreshCw } from 'lucide-react'
import { configuracaoSupabase } from '../configuracao'

export default function FotoRegistro({ caminho, restrita = false }: { caminho: string; restrita?: boolean }) {
  const [aberta, setAberta] = useState(false)
  const [revisao, setRevisao] = useState(0)
  const [url, setUrl] = useState('')
  const [erro, setErro] = useState(false)
  useEffect(() => {
    if (!aberta) return
    const controller = new AbortController()
    let objeto = ''
    async function carregar() {
      setErro(false)
      setUrl('')
      const config = configuracaoSupabase()
      if (!config) throw new Error('Foto indisponível.')
      const headers: Record<string, string> = { apikey: config.chave }
      if (restrita) {
        const { clienteRevisao } = await import('../revisao/api')
        const sessao = await clienteRevisao().auth.getSession()
        if (!sessao.data.session) throw new Error('Entre novamente para consultar a foto.')
        headers.Authorization = 'Bearer ' + sessao.data.session.access_token
      }
      const resposta = await fetch(config.url + '/storage/v1/object/authenticated/fotos-campo/' + caminho, {
        headers, cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
      })
      if (!resposta.ok) throw new Error('Foto indisponível.')
      const blob = await resposta.blob()
      if (controller.signal.aborted) return
      objeto = URL.createObjectURL(blob)
      setUrl(objeto)
    }
    void carregar().catch(() => { if (!controller.signal.aborted) setErro(true) })
    return () => { controller.abort(); if (objeto) URL.revokeObjectURL(objeto) }
  }, [aberta, caminho, restrita, revisao])
  return <section className="record-photo" aria-label="Foto do local">
    {!aberta && <button type="button" className="photo-load-button" onClick={() => setAberta(true)}>
      <Camera size={18} aria-hidden="true" />Ver foto do local
    </button>}
    {aberta && !url && !erro && <p className="panel-note" role="status">Carregando foto…</p>}
    {erro && <div className="photo-failure" role="status">
      <p>Não foi possível carregar a foto.</p>
      <button type="button" className="photo-load-button" onClick={() => setRevisao((valor) => valor + 1)}>
        <RefreshCw size={16} aria-hidden="true" />Tentar carregar novamente
      </button>
    </div>}
    {url && <img src={url} alt="Foto do local" className="record-photo-image" />}
  </section>
}
