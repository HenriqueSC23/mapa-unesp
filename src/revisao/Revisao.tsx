import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, ChevronRight, LoaderCircle, LogOut, RefreshCw, Search, ShieldCheck, X } from 'lucide-react'
import type { Coordenadas } from '../mapa/dados'
import FotoRegistro from '../mapa/FotoRegistro'
import VerificacaoHumana, { chaveTurnstile } from '../VerificacaoHumana'
import { carregarFila, clienteRevisao, revisarRegistro } from './api'
import type { RegistroRevisao, Situacao } from './api'
import { tipoAtivacao } from './convite'
import '../cadastro/formulario.css'
import './revisao.css'

const rotulos: Record<Situacao, string> = { pendente: 'Pendentes', aprovado: 'Aprovados', rejeitado: 'Rejeitados' }
const situacoes: Record<Situacao, string> = { pendente: 'Pendente', aprovado: 'Aprovado', rejeitado: 'Rejeitado' }
export default function Revisao({ onLocal, onDecisao }: {
  onLocal: (local: Coordenadas | null) => void
  onDecisao: () => void
}) {
  const [acesso, setAcesso] = useState<'carregando' | 'entrar' | 'negado' | 'autorizado' | 'erro'>('carregando')
  const [situacao, setSituacao] = useState<Situacao>('pendente')
  const [busca, setBusca] = useState('')
  const [pagina, setPagina] = useState(0)
  const [fila, setFila] = useState<RegistroRevisao[]>([])
  const [total, setTotal] = useState(0)
  const [carregando, setCarregando] = useState(false)
  const [erroFila, setErroFila] = useState('')
  const [revisao, setRevisao] = useState(0)
  const [selecionado, setSelecionado] = useState<RegistroRevisao | null>(null)
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [definindoSenha, setDefinindoSenha] = useState(() => Boolean(tipoAtivacao(window.location.hash)))
  const [novaSenha, setNovaSenha] = useState('')
  const [repeticaoSenha, setRepeticaoSenha] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [verificacao, setVerificacao] = useState(0)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [publicarFoto, setPublicarFoto] = useState(false)
  const [confirmacao, setConfirmacao] = useState<'aprovado' | 'rejeitado' | null>(null)
  const [mensagem, setMensagem] = useState('')
  const travado = useRef(false)
  const tituloDetalhe = useRef<HTMLHeadingElement>(null)
  const origem = useRef('')

  useEffect(() => {
    let ativo = true
    let versao = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    const conferir = async () => {
      const pedido = ++versao
      if (ativo) {
        setAcesso('carregando')
        setFila([])
        setSelecionado(null)
      }
      try {
        const banco = clienteRevisao()
        const sessao = await banco.auth.getSession()
        if (sessao.error) throw sessao.error
        if (!ativo || pedido !== versao) return
        if (!sessao.data.session) { setAcesso('entrar'); return }
        const papel = await banco.rpc('e_revisor')
        if (!ativo || pedido !== versao) return
        if (papel.error) throw papel.error
        setAcesso(papel.data === true ? 'autorizado' : 'negado')
      } catch {
        if (ativo && pedido === versao) setAcesso('erro')
      }
    }
    void conferir()
    let cancelar: (() => void) | undefined
    try {
      const { data } = clienteRevisao().auth.onAuthStateChange((evento) => {
        if (evento === 'INITIAL_SESSION') return
        // As consultas da sessão ocorrem fora do callback de Auth.
        if (evento === 'SIGNED_OUT') { setAcesso('entrar'); setSelecionado(null); setFila([]) }
        clearTimeout(timer)
        timer = setTimeout(() => { void conferir() }, 0)
      })
      cancelar = () => data.subscription.unsubscribe()
    } catch { /* A mensagem de indisponibilidade é exibida pela conferência. */ }
    return () => { ativo = false; versao += 1; clearTimeout(timer); cancelar?.() }
  }, [])

  useEffect(() => {
    if (acesso !== 'autorizado') return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      setCarregando(true)
      setErroFila('')
      carregarFila(situacao, busca, pagina, controller.signal).then((resultado) => {
        if (controller.signal.aborted) return
        setFila(resultado.registros)
        setTotal(resultado.total)
      }).catch(() => {
        if (!controller.signal.aborted) {
          setFila([])
          setErroFila('Não foi possível carregar a fila. Confira sua conexão ou entre novamente.')
        }
      }).finally(() => { if (!controller.signal.aborted) setCarregando(false) })
    }, 250)
    return () => { clearTimeout(timer); controller.abort() }
  }, [acesso, situacao, busca, pagina, revisao])

  useEffect(() => {
    onLocal(selecionado ? [selecionado.longitude, selecionado.latitude] : null)
    if (selecionado) {
      document.getElementById('conteudo-consulta')?.scrollTo(0, 0)
      tituloDetalhe.current?.focus({ preventScroll: true })
    }
  }, [selecionado, onLocal])

  async function entrar(event: React.FormEvent) {
    event.preventDefault()
    if (travado.current || (chaveTurnstile && !captchaToken)) return
    travado.current = true
    setOcupado(true)
    setErro('')
    try {
      const resposta = await clienteRevisao().auth.signInWithPassword({ email: email.trim(), password: senha, options: { captchaToken: captchaToken || undefined } })
      if (resposta.error) throw resposta.error
      setSenha('')
    } catch { setErro('Não foi possível entrar. Confira e-mail, senha e conexão.') }
    finally { travado.current = false; setOcupado(false); setCaptchaToken(''); setVerificacao((valor) => valor + 1) }
  }

  async function sair() {
    if (travado.current) return
    setOcupado(true)
    try {
      const resposta = await clienteRevisao().auth.signOut({ scope: 'local' })
      if (resposta.error) throw resposta.error
      setSenha('')
    } catch { setErro('Não foi possível encerrar a sessão. Tente novamente.') }
    finally { setOcupado(false) }
  }

  async function definirSenha(event: React.FormEvent) {
    event.preventDefault()
    if (travado.current) return
    if (novaSenha.length < 12) { setErro('Use uma senha com pelo menos 12 caracteres.'); return }
    if (novaSenha !== repeticaoSenha) { setErro('As senhas precisam ser iguais.'); return }
    travado.current = true
    setOcupado(true)
    setErro('')
    try {
      const resposta = await clienteRevisao().auth.updateUser({ password: novaSenha })
      if (resposta.error) throw resposta.error
      setNovaSenha('')
      setRepeticaoSenha('')
      setDefinindoSenha(false)
      setMensagem('Senha definida. Seu acesso à revisão está pronto.')
    } catch { setErro('Não foi possível definir a senha. Confira a conexão ou solicite um novo convite à equipe.') }
    finally { travado.current = false; setOcupado(false) }
  }

  async function decidir() {
    if (!selecionado || !confirmacao || travado.current) return
    travado.current = true
    setOcupado(true)
    setErro('')
    try {
      await revisarRegistro(selecionado.id, confirmacao, publicarFoto)
      setMensagem(confirmacao === 'aprovado' ? 'Registro aprovado e disponível no mapa.' : 'Registro rejeitado.')
      setSelecionado(null)
      setConfirmacao(null)
      setPagina(0)
      setRevisao((valor) => valor + 1)
      onDecisao()
      document.getElementById('titulo-consulta')?.focus({ preventScroll: true })
    } catch (falha) {
      setErro((falha as Error).message)
    } finally { travado.current = false; setOcupado(false) }
  }

  if (acesso === 'carregando') return <p role="status" className="panel-note">Verificando acesso à revisão…</p>
  if (acesso === 'erro') return <div className="review-access">
    <ShieldCheck size={28} aria-hidden="true" />
    <h3>Revisão indisponível</h3>
    <p>Não foi possível verificar seu acesso. Confira a conexão e reabra a revisão.</p>
  </div>
  if (acesso === 'entrar' && definindoSenha) return <div className="review-access">
    <ShieldCheck size={28} aria-hidden="true" /><h3>Convite indisponível</h3>
    <p>Este link expirou ou já foi utilizado. Solicite um novo convite à equipe responsável.</p>
    <button type="button" className="secondary-button" onClick={() => { setDefinindoSenha(false); setErro('') }}>Entrar com senha</button>
  </div>
  if (acesso === 'entrar') return <form className="registration-form review-login" onSubmit={(event) => { void entrar(event) }}>
    <ShieldCheck size={28} aria-hidden="true" className="review-symbol" />
    <h3>Entrar na revisão</h3>
    <p className="field-help">Use a conta autorizada pela equipe da disciplina.</p>
    <div className="registration-fields">
      <div className="registration-field"><label htmlFor="revisao-email">E-mail</label>
        <input id="revisao-email" type="email" autoComplete="username" required value={email}
          onChange={(event) => setEmail(event.target.value)} /></div>
      <div className="registration-field"><label htmlFor="revisao-senha">Senha</label>
        <input id="revisao-senha" type="password" autoComplete="current-password" required value={senha}
          onChange={(event) => setSenha(event.target.value)} /></div>
    </div>
    {erro && <p className="submit-error" role="alert">{erro}</p>}
    <VerificacaoHumana key={verificacao} onToken={setCaptchaToken} />
    <button type="submit" className="primary-button" disabled={ocupado || Boolean(chaveTurnstile && !captchaToken)}>{ocupado ? 'Entrando…' : 'Entrar'}</button>
  </form>
  if (definindoSenha) return <form className="registration-form review-login" onSubmit={(event) => { void definirSenha(event) }}>
    <ShieldCheck size={28} aria-hidden="true" className="review-symbol" />
    <h3>Definir senha de revisão</h3>
    <p className="field-help">Escolha uma senha com pelo menos 12 caracteres para acessar esta conta.</p>
    <div className="registration-fields">
      <div className="registration-field"><label htmlFor="revisao-nova-senha">Nova senha</label>
        <input id="revisao-nova-senha" type="password" autoComplete="new-password" minLength={12} required value={novaSenha}
          disabled={ocupado} onChange={(event) => setNovaSenha(event.target.value)} /></div>
      <div className="registration-field"><label htmlFor="revisao-repetir-senha">Repetir senha</label>
        <input id="revisao-repetir-senha" type="password" autoComplete="new-password" minLength={12} required value={repeticaoSenha}
          disabled={ocupado} onChange={(event) => setRepeticaoSenha(event.target.value)} /></div>
    </div>
    {erro && <p className="submit-error" role="alert">{erro}</p>}
    <button type="submit" className="primary-button" disabled={ocupado}>{ocupado ? 'Salvando senha…' : 'Definir senha'}</button>
  </form>
  if (acesso === 'negado') return <div className="review-access">
    <ShieldCheck size={28} aria-hidden="true" /><h3>Acesso restrito</h3>
    <p>Esta conta precisa ser autorizada pela equipe responsável para revisar os registros.</p>
    <button type="button" className="secondary-button" onClick={() => { void sair() }} disabled={ocupado}>Usar outra conta</button>
    {erro && <p role="alert" className="field-error">{erro}</p>}
  </div>

  if (selecionado) return <article className="review-detail">
    <button type="button" className="text-button" disabled={ocupado} onClick={() => {
      setSelecionado(null); setConfirmacao(null); setErro('')
      requestAnimationFrame(() => document.getElementById(origem.current)?.focus())
    }}><ArrowLeft size={16} aria-hidden="true" />Voltar à fila</button>
    <span className={'review-status status-' + selecionado.status}>{situacoes[selecionado.status]}</span>
    <h3 ref={tituloDetalhe} tabIndex={-1} className="review-record-title">{selecionado.titulo}</h3>
    <p className="review-category">{selecionado.categoria}{selecionado.subcategoria && ' · ' + selecionado.subcategoria}</p>
    <dl className="feature-info review-info">
      <div className="feature-row"><dt>Observação</dt><dd>{selecionado.observacao || 'Sem observação.'}</dd></div>
      <div className="feature-row"><dt>Localização</dt><dd>{selecionado.latitude.toFixed(6)}, {selecionado.longitude.toFixed(6)}</dd></div>
      <div className="feature-row"><dt>Origem</dt><dd>{selecionado.origem === 'morador' ? 'Relato de morador' : selecionado.origem === 'turma' ? 'Observação da turma' : 'Contribuição de campo'}</dd></div>
      <div className="feature-row"><dt>Quem registrou <span className="restricted-label">Restrito</span></dt><dd>{selecionado.nome_autor}</dd></div>
      <div className="feature-row"><dt>Enviado em</dt><dd>{new Date(selecionado.enviado_em).toLocaleString('pt-BR')}</dd></div>
    </dl>
    {selecionado.foto_caminho ? <FotoRegistro key={selecionado.id} caminho={selecionado.foto_caminho} restrita /> : <p className="panel-note">Registro enviado sem foto.</p>}
    {selecionado.status === 'pendente' && <div className="review-decision">
      {selecionado.foto_caminho && <label className="layer-row photo-permission">
        <span>Publicar a foto junto ao ponto</span>
        <input type="checkbox" checked={publicarFoto} disabled={ocupado} onChange={(event) => setPublicarFoto(event.target.checked)} />
        <span className="layer-switch" aria-hidden="true"><Check size={13} /></span>
      </label>}
      <p className="field-help">Confira localização e conteúdo antes de aprovar. A publicação da foto deve respeitar as regras da disciplina.</p>
      {confirmacao ? <div className="decision-confirmation">
        <h3>{confirmacao === 'aprovado' ? 'Aprovar este registro?' : 'Rejeitar este registro?'}</h3>
        <p>{confirmacao === 'aprovado'
          ? publicarFoto ? 'O ponto e a foto ficarão disponíveis na consulta pública.' : 'O ponto ficará disponível na consulta pública.'
          : 'O registro ficará fora da consulta pública.'}</p>
        <button type="button" className="primary-button" disabled={ocupado} onClick={() => { void decidir() }}>
          {ocupado ? <LoaderCircle size={18} className="spinning" aria-hidden="true" /> : <Check size={18} aria-hidden="true" />}
          {ocupado ? 'Confirmando…' : confirmacao === 'aprovado' ? 'Confirmar aprovação' : 'Confirmar rejeição'}
        </button>
        <button type="button" className="text-button" disabled={ocupado} onClick={() => { setConfirmacao(null); setErro('') }}>Voltar à conferência</button>
      </div> : <div className="review-actions">
        <button type="button" className="primary-button" onClick={() => setConfirmacao('aprovado')}><Check size={18} aria-hidden="true" />Aprovar</button>
        <button type="button" className="secondary-button" onClick={() => setConfirmacao('rejeitado')}><X size={18} aria-hidden="true" />Rejeitar</button>
      </div>}
      {erro && <p className="submit-error" role="alert">{erro}</p>}
    </div>}
    {selecionado.status === 'aprovado' && selecionado.foto_caminho && (
      <p className="panel-note">{selecionado.publicar_foto ? 'Foto autorizada para publicação.' : 'Foto restrita à revisão e à pessoa que enviou.'}</p>
    )}
  </article>

  return <div className="review-queue">
    <div className="review-toolbar">
      <span className="review-access-label"><ShieldCheck size={17} aria-hidden="true" />Equipe revisora</span>
      <button type="button" className="icon-button" aria-label="Sair da revisão" disabled={ocupado} onClick={() => { void sair() }}><LogOut size={18} aria-hidden="true" /></button>
    </div>
    <div className="review-tabs" role="group" aria-label="Situação dos registros">
      {(Object.keys(rotulos) as Situacao[]).map((valor) => <button type="button" key={valor}
        aria-pressed={situacao === valor} onClick={() => { setSituacao(valor); setPagina(0); setFila([]); setMensagem('') }}>{rotulos[valor]}</button>)}
    </div>
    <div className="review-search">
      <Search size={17} aria-hidden="true" /><input type="search" aria-label="Buscar registros na fila" value={busca}
        placeholder="Buscar por título" onChange={(event) => { setBusca(event.target.value); setPagina(0); setFila([]) }} />
      <button type="button" className="icon-button" aria-label="Atualizar fila" onClick={() => setRevisao((valor) => valor + 1)}><RefreshCw size={17} aria-hidden="true" /></button>
    </div>
    {mensagem && <p role="status" className="review-notice">{mensagem}</p>}
    {erro && <p role="alert" className="field-error">{erro}</p>}
    {carregando ? <p role="status" className="panel-note">Carregando registros…</p> : erroFila
      ? <p role="alert" className="submit-error">{erroFila}</p>
      : fila.length === 0 ? <p className="review-empty" role="status">{busca ? 'Nenhum registro encontrado.' : 'Nenhum registro nesta situação.'}</p>
        : <>
          <div className="layers-heading"><h3>{rotulos[situacao]}</h3><span className="subtle-number">{total} {total === 1 ? 'registro' : 'registros'}</span></div>
          <ul className="review-list">{fila.map((registro) => <li key={registro.id}>
            <button type="button" id={'revisar-' + registro.id} onClick={(event) => {
              origem.current = event.currentTarget.id
              setSelecionado(registro); setPublicarFoto(false); setConfirmacao(null); setErro(''); setMensagem('')
            }}>
              <span><strong>{registro.titulo}</strong><small>{registro.categoria}</small>
                <span className={'review-status status-' + registro.status}>{situacoes[registro.status]}</span></span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </li>)}</ul>
          <div className="review-pagination">
            <button type="button" className="text-button" disabled={pagina === 0} onClick={() => setPagina((valor) => valor - 1)}>Anterior</button>
            <span>Página {pagina + 1}</span>
            <button type="button" className="text-button" disabled={(pagina + 1) * 30 >= total} onClick={() => setPagina((valor) => valor + 1)}>Próxima</button>
          </div>
        </>}
  </div>
}
