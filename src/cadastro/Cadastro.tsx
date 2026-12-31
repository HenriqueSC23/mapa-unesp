import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Camera, Check, CheckCircle2, LoaderCircle, LocateFixed, MapPin, Send, Trash2 } from 'lucide-react'
import { CampoSelect } from '../mapa/Painel'
import { camadas } from '../mapa/dados'
import type { Categoria, Coordenadas } from '../mapa/dados'
import { camposVazios, dadosRegistro, exigeObservacao, novoIdRegistro, subcategorias, validarCadastro } from './regras'
import type { CamposCadastro } from './regras'
import { prepararFoto } from './foto'
import { clienteCadastro, enviarRegistro } from './envio'
import VerificacaoHumana, { chaveTurnstile } from '../VerificacaoHumana'
import './formulario.css'

export type EtapaCadastro = 'posicao' | 'dados' | 'sucesso'
const opcoesCategoria = [{ value: '', label: 'Selecione' }, ...camadas.map(({ nome }) => ({ value: nome, label: nome }))]

export default function Cadastro({ pino, etapa, sair, onEtapa, onPosicao, onFechar, onContinuar }: {
  pino: Coordenadas
  etapa: EtapaCadastro
  sair: boolean
  onEtapa: (etapa: EtapaCadastro) => void
  onPosicao: (pino: Coordenadas) => void
  onFechar: () => void
  onContinuar: () => void
}) {
  const [campos, setCampos] = useState<CamposCadastro>(camposVazios)
  const [erros, setErros] = useState<ReturnType<typeof validarCadastro>>({})
  const [foto, setFoto] = useState<Blob | null>(null)
  const [preview, setPreview] = useState('')
  const [preparando, setPreparando] = useState(false)
  const [erroFoto, setErroFoto] = useState('')
  const [erroEnvio, setErroEnvio] = useState('')
  const [progresso, setProgresso] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [verificacao, setVerificacao] = useState(0)
  const [tentado, setTentado] = useState(false)
  const [localizando, setLocalizando] = useState(false)
  const [avisoLocal, setAvisoLocal] = useState('')
  const [id] = useState(novoIdRegistro)
  const formulario = useRef<HTMLFormElement>(null)
  const travado = useRef(false)
  const arquivo = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  const geracaoFoto = useRef(0)
  const geracaoLocal = useRef(0)

  useEffect(() => () => {
    geracaoFoto.current += 1
    geracaoLocal.current += 1
  }, [])

  useEffect(() => {
    if (!foto) { setPreview(''); return }
    const url = URL.createObjectURL(foto)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [foto])

  useEffect(() => {
    const proteger = (event: BeforeUnloadEvent) => { if (etapa !== 'sucesso') event.preventDefault() }
    window.addEventListener('beforeunload', proteger)
    return () => window.removeEventListener('beforeunload', proteger)
  }, [etapa])

  function alterar<K extends keyof CamposCadastro>(campo: K, valor: CamposCadastro[K]) {
    setCampos((atual) => ({ ...atual, [campo]: valor }))
    setErros((atual) => ({ ...atual, [campo]: undefined }))
  }

  async function escolherFoto(file?: File) {
    if (!file) return
    const geracao = ++geracaoFoto.current
    setPreparando(true)
    setErroFoto('')
    try {
      const preparada = await prepararFoto(file)
      if (geracao === geracaoFoto.current) setFoto(preparada)
    } catch (erro) {
      if (geracao === geracaoFoto.current) setErroFoto((erro as Error).message)
    } finally {
      if (geracao === geracaoFoto.current) setPreparando(false)
    }
  }

  function localizar() {
    if (!navigator.geolocation) { setAvisoLocal('Localização indisponível. Marque o local no mapa.'); return }
    setLocalizando(true)
    setAvisoLocal('')
    const geracao = ++geracaoLocal.current
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (geracao !== geracaoLocal.current) return
      onPosicao([coords.longitude, coords.latitude])
      setLocalizando(false)
      setAvisoLocal('Localização encontrada. Confira e ajuste o pino no mapa.')
    }, () => {
      if (geracao !== geracaoLocal.current) return
      setLocalizando(false)
      setAvisoLocal('Não foi possível usar sua localização. Marque o local no mapa.')
    }, { timeout: 10000, maximumAge: 30000, enableHighAccuracy: true })
  }

  async function enviar() {
    if (travado.current || preparando || (chaveTurnstile && !captchaToken)) return
    const novosErros = validarCadastro(campos)
    setErros(novosErros)
    if (Object.keys(novosErros).length) {
      requestAnimationFrame(() => formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    travado.current = true
    setErroEnvio('')
    setTentado(true)
    setProgresso('Preparando envio…')
    try {
      await enviarRegistro(clienteCadastro(), id, dadosRegistro(campos, pino), foto, setProgresso, captchaToken || undefined)
      onEtapa('sucesso')
    } catch {
      setErroEnvio('Não foi possível confirmar o envio. Seus dados foram mantidos. Tente novamente para concluir o mesmo registro.')
      setCaptchaToken('')
      setVerificacao((valor) => valor + 1)
    } finally {
      travado.current = false
      setProgresso('')
    }
  }

  if (sair && !progresso && etapa !== 'sucesso') return (
    <div className="registration-message">
      <h3>Fechar este cadastro?</h3>
      <p>O preenchimento será descartado. Se um envio já chegou ao servidor, ele continuará registrado para revisão.</p>
      <button className="primary-button" onClick={onContinuar} autoFocus>Continuar preenchendo</button>
      <button className="secondary-button" onClick={onFechar}>Fechar cadastro</button>
    </div>
  )
  if (etapa === 'sucesso') return (
    <div className="registration-message" role="status">
      <CheckCircle2 className="success-symbol" size={40} strokeWidth={1.5} aria-hidden="true" />
      <h3>Registro enviado para revisão</h3>
      <p>A equipe vai conferir a localização, os dados e a foto antes da publicação no mapa.</p>
      <p className="registration-reference">Protocolo {id}</p>
      <button type="button" className="primary-button" onClick={onFechar}>Voltar ao mapa <Check size={18} aria-hidden="true" /></button>
    </div>
  )
  if (etapa === 'posicao') return (
    <div className="registration-position">
      <p className="registration-instruction">Toque no mapa ou arraste o pino até o local. Pelo teclado, use as setas com o pino selecionado.</p>
      <button type="button" className="secondary-button" onClick={localizar} disabled={localizando}>
        <LocateFixed size={18} aria-hidden="true" />{localizando ? 'Buscando localização…' : 'Usar minha localização'}
      </button>
      {avisoLocal && <p className="field-help" role="status">{avisoLocal}</p>}
      <p className="coordinate-value" aria-label="Coordenadas do pino">{pino[1].toFixed(6)}, {pino[0].toFixed(6)}</p>
      <button type="button" className="primary-button" disabled={localizando} onClick={() => onEtapa('dados')}>Confirmar local <ArrowRight size={18} aria-hidden="true" /></button>
    </div>
  )

  function campoTexto(chave: 'titulo' | 'nome_autor', titulo: string, limite: number) {
    return <div className="registration-field">
      <label htmlFor={'cadastro-' + chave}>{titulo} <span aria-hidden="true">*</span></label>
      <input id={'cadastro-' + chave} value={campos[chave]} maxLength={limite} required
        aria-invalid={Boolean(erros[chave])} aria-describedby={erros[chave] ? chave + '-erro' : undefined}
        onChange={(event) => alterar(chave, event.target.value)} />
      {erros[chave] && <p className="field-error" id={chave + '-erro'}>{erros[chave]}</p>}
    </div>
  }
  return (
    <form className="registration-form" ref={formulario} noValidate onSubmit={(event) => { event.preventDefault(); void enviar() }}>
      <div className="registration-location">
        <MapPin size={18} aria-hidden="true" />
        <span><strong>Local confirmado</strong><small>{pino[1].toFixed(6)}, {pino[0].toFixed(6)}</small></span>
        <button className="text-button" type="button" disabled={tentado} onClick={() => onEtapa('posicao')}>Ajustar</button>
      </div>
      <p className="field-help">Os campos com * são obrigatórios.</p>
      <fieldset disabled={tentado} className="registration-fields">
        {campoTexto('titulo', 'Nome do local ou título', 160)}
        <CampoSelect id="cadastro-categoria" titulo="Categoria *" opcoes={opcoesCategoria} valor={campos.categoria}
          erro={erros.categoria} desativado={tentado} onAlterar={(valor) => {
            alterar('categoria', valor as Categoria | '')
            alterar('subcategoria', '')
          }} />
        {campos.categoria && <CampoSelect id="cadastro-subcategoria" titulo="Tipo de local"
          desativado={tentado} erro={erros.subcategoria} valor={campos.subcategoria}
          opcoes={[{ value: '', label: 'Selecione (opcional)' }, ...subcategorias[campos.categoria].map((tipo) => ({ value: tipo, label: tipo }))]}
          onAlterar={(valor) => alterar('subcategoria', valor)} />}
        <div className="registration-field">
          <label htmlFor="cadastro-observacao">Observação {exigeObservacao(campos.categoria) && <span aria-hidden="true">*</span>}</label>
          <textarea id="cadastro-observacao" rows={3} maxLength={2000} value={campos.observacao}
            required={exigeObservacao(campos.categoria)} aria-invalid={Boolean(erros.observacao)}
            aria-describedby={erros.observacao ? 'observacao-erro' : undefined}
            onChange={(event) => alterar('observacao', event.target.value)} />
          {erros.observacao && <p className="field-error" id="observacao-erro">{erros.observacao}</p>}
        </div>
        <CampoSelect id="cadastro-origem" titulo="Origem do relato" valor={campos.origem}
          desativado={tentado} opcoes={[{ value: '', label: 'Selecione (opcional)' }, { value: 'turma', label: 'Observação da turma' }, { value: 'morador', label: 'Relato de morador' }]}
          onAlterar={(valor) => alterar('origem', valor as CamposCadastro['origem'])} />
        {campoTexto('nome_autor', 'Quem está registrando', 120)}
        <p className="field-help">Seu nome fica restrito a você e à equipe revisora.</p>
      </fieldset>
      <section className="registration-photo" aria-labelledby="foto-titulo">
        <h3 id="foto-titulo">Foto do local <span>Opcional</span></h3>
        <p className="field-help">JPEG, PNG ou WebP de até 20 MB. A imagem será reduzida para até 500 KB.</p>
        {preview && <img src={preview} className="photo-preview" alt="Prévia da foto do local" />}
        <input className="sr-only" type="file" tabIndex={-1} aria-label="Escolher foto" ref={arquivo} accept="image/jpeg,image/png,image/webp"
          onChange={(event) => { void escolherFoto(event.target.files?.[0]); event.target.value = '' }} disabled={tentado} />
        <input className="sr-only" type="file" tabIndex={-1} aria-label="Tirar foto" ref={camera} capture="environment" accept="image/jpeg,image/png,image/webp"
          onChange={(event) => { void escolherFoto(event.target.files?.[0]); event.target.value = '' }} disabled={tentado} />
        <div className="photo-actions">
          <button type="button" className="secondary-button" disabled={tentado || preparando} onClick={() => arquivo.current?.click()}>{preview ? 'Trocar foto' : 'Escolher foto'}</button>
          <button type="button" className="secondary-button camera-button" disabled={tentado || preparando} onClick={() => camera.current?.click()}><Camera size={18} aria-hidden="true" />Tirar foto</button>
          {preview && <button type="button" className="icon-button" aria-label="Remover foto" disabled={tentado || preparando} onClick={() => { setFoto(null); setErroFoto('') }}><Trash2 size={18} aria-hidden="true" /></button>}
        </div>
        {preparando && <p role="status" className="field-help">Preparando foto…</p>}
        {erroFoto && <p role="alert" className="field-error">{erroFoto}</p>}
      </section>
      <div className="registration-submit">
        <VerificacaoHumana key={verificacao} onToken={setCaptchaToken} />
        {erroEnvio && <p role="alert" className="submit-error">{erroEnvio}</p>}
        <p className="field-help">O ponto e a foto passam pela revisão antes de aparecer no mapa.</p>
        <button className="primary-button" type="submit" disabled={Boolean(progresso) || preparando || Boolean(chaveTurnstile && !captchaToken)}>
          {progresso ? <LoaderCircle className="spinning" size={18} aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}
          {progresso || (erroEnvio ? 'Tentar novamente' : 'Enviar para revisão')}
        </button>
        <span role="status" className="sr-only">{progresso}</span>
        {!tentado && <button className="text-button" type="button" onClick={() => onEtapa('posicao')}><ArrowLeft size={16} aria-hidden="true" />Voltar ao local</button>}
      </div>
    </form>
  )
}
