import { lazy, Suspense, useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { BookOpen, ChevronDown, CircleHelp, Layers3, MapPin, Plus, Search, ShieldCheck, X } from 'lucide-react'
import Mapa from './mapa/Mapa'
import type { Foco } from './mapa/Mapa'
import type { Aba } from './mapa/Painel'
import { camadas, exibirFeicao, feicoes, gavetaCompacta, gavetaExpandida, lugaresDaPrancha } from './mapa/dados'
import { usePublicados } from './mapa/usePublicados'
import { feicaoDoRegistro, lugarDaFeicao } from './mapa/registros'
import type { Categoria, Coordenadas, Feicao, FiltrosHabitacao, Lugar } from './mapa/dados'
import type { EtapaCadastro } from './cadastro/Cadastro'
import { tipoAtivacao } from './revisao/convite'
import { dispensarConvite, mostrarConvite } from './ajuda/tipos'
import type { VistaGuia } from './ajuda/tipos'

const Busca = lazy(() => import('./mapa/Busca'))
const Painel = lazy(() => import('./mapa/Painel'))
const Cadastro = lazy(() => import('./cadastro/Cadastro'))
const Revisao = lazy(() => import('./revisao/Revisao'))
const Ajuda = lazy(() => import('./ajuda/Ajuda'))

const filtrosIniciais: FiltrosHabitacao = { decada: '', programa: '' }
const consultaEstreita = '(max-width: 760px)'
const telaEstreita = () => window.matchMedia(consultaEstreita).matches
const alturaJanela = () => window.innerHeight

function observarJanela(atualizar: () => void) {
  window.addEventListener('resize', atualizar)
  return () => window.removeEventListener('resize', atualizar)
}

export default function App() {
  const [aba, setAba] = useState<Aba>(() => tipoAtivacao(window.location.hash) ? 'revisao' : 'camadas')
  const movel = useSyncExternalStore(observarJanela, telaEstreita)
  const altura = useSyncExternalStore(observarJanela, alturaJanela)
  const [painelAberto, setPainelAberto] = useState(() => Boolean(tipoAtivacao(window.location.hash)) || !telaEstreita())
  const [fichaExpandida, setFichaExpandida] = useState(false)
  const [visiveis, setVisiveis] = useState(() => new Set<Categoria>(camadas.map(({ nome }) => nome)))
  const [filtros, setFiltros] = useState<FiltrosHabitacao>(filtrosIniciais)
  const [selecionado, setSelecionado] = useState<Lugar | null>(null)
  const [foco, setFoco] = useState<Foco>({ tipo: 'inicio' })
  const [cadastrando, setCadastrando] = useState(false)
  const [etapaCadastro, setEtapaCadastro] = useState<EtapaCadastro>('posicao')
  const [sairCadastro, setSairCadastro] = useState(false)
  const [pino, setPino] = useState<Coordenadas>([-49.1004, -22.3163])
  const [pinoRevisao, setPinoRevisao] = useState<Coordenadas | null>(null)
  const [ajudaCarregada, setAjudaCarregada] = useState(false)
  const [ajudaAberta, setAjudaAberta] = useState(false)
  const [conviteAjuda, setConviteAjuda] = useState(mostrarConvite)
  const publicados = usePublicados()
  const feicoesPublicadas = useMemo(() => publicados.registros.map(feicaoDoRegistro), [publicados.registros])
  const todasFeicoes = useMemo(() => [...feicoes, ...feicoesPublicadas], [feicoesPublicadas])
  const feicoesPorId = useMemo(() => new Map(todasFeicoes.map((item) => [item.id, item])), [todasFeicoes])
  const lugaresPublicados = useMemo(() => feicoesPublicadas.map(lugarDaFeicao), [feicoesPublicadas])
  const contagens = useMemo(() => new Map(camadas.map(({ nome }) => [nome,
    todasFeicoes.filter((feicao) => feicao.properties.categoria === nome).length])), [todasFeicoes])
  const mostrarLocalRevisao = useCallback((local: Coordenadas | null) => {
    setPinoRevisao(local)
    if (local) setFoco({ tipo: 'pino', coordenadas: local })
  }, [])
  const retorno = useRef<HTMLElement | SVGElement | null>(null)
  const moverFoco = useRef(false)
  const receberTitulo = useCallback((elemento: HTMLHeadingElement | null) => {
    if (!elemento || !moverFoco.current) return
    moverFoco.current = false
    const focoAnterior = document.activeElement
    requestAnimationFrame(() => {
      if (elemento.isConnected && document.activeElement === focoAnterior) elemento.focus({ preventScroll: true })
    })
  }, [])
  const compactoCadastro = cadastrando && etapaCadastro === 'posicao'
  const fracao = compactoCadastro || (aba === 'local' && !fichaExpandida) ? gavetaCompacta : gavetaExpandida
  const alturaSobreMapa = movel && painelAberto ? Math.ceil(altura * fracao) : 0
  const feicaoSelecionada = selecionado?.feicao_id ? feicoesPorId.get(selecionado.feicao_id) : undefined
  const feicoesVisiveis = useMemo(() => todasFeicoes.filter((item) => exibirFeicao(item, visiveis, filtros)), [todasFeicoes, visiveis, filtros])

  function abrirAba(proxima: Aba, origem?: HTMLElement | SVGElement | null) {
    if (origem) {
      retorno.current = origem
      moverFoco.current = true
    }
    setAba(proxima)
    setPainelAberto(true)
  }

  function restaurarFoco() {
    const anterior = retorno.current
    const destino = anterior?.isConnected && anterior.getClientRects().length > 0
      ? anterior
      : document.getElementById('busca-lugar')
    destino?.focus({ preventScroll: true })
  }

  function fecharPainel() {
    if (cadastrando) {
      if (etapaCadastro === 'sucesso') encerrarCadastro()
      else setSairCadastro(true)
      return
    }
    moverFoco.current = false
    setPainelAberto(false)
    restaurarFoco()
  }

  function alternarPainel(proxima: Aba, origem: HTMLElement) {
    if (painelAberto && aba === proxima) {
      setPainelAberto(false)
      return
    }
    abrirAba(proxima, origem)
  }

  function alternarCamada(categoria: Categoria) {
    setVisiveis((atuais) => {
      const resultado = new Set(atuais)
      if (resultado.has(categoria)) resultado.delete(categoria)
      else resultado.add(categoria)
      return resultado
    })
  }

  function abrirLocal(lugar: Lugar, origem: HTMLElement | SVGElement | null, veioDoMapa = false) {
    if (cadastrando) {
      definirPosicao(lugar.coordenadas)
      return
    }
    if (painelAberto && aba === 'revisao') return
    const feicao = lugar.feicao_id ? feicoesPorId.get(lugar.feicao_id) : undefined
    if (feicao) {
      const { categoria } = feicao.properties
      setVisiveis((atuais) => new Set(atuais).add(categoria))
      if (categoria === 'Habitação' && !veioDoMapa) setFiltros(filtrosIniciais)
    }
    setSelecionado(lugar)
    setFichaExpandida(false)
    setFoco({ tipo: 'lugar', lugar, feicao, manterZoom: veioDoMapa })
    abrirAba('local', origem)
  }

  function selecionarFeicao(feicao: Feicao) {
    const lugar = lugaresDaPrancha.find((item) => item.feicao_id === feicao.id) ??
      (feicao.properties.registro_campo ? lugarDaFeicao(feicao) : undefined)
    if (lugar) abrirLocal(lugar, document.activeElement instanceof SVGElement ? document.activeElement : document.getElementById('mapa-navegavel'), true)
  }

  function mostrarRecorte() {
    setFoco({ tipo: 'recorte' })
  }

  function definirPosicao(coordenadas: Coordenadas) {
    setPino(coordenadas)
    setFoco({ tipo: 'pino', coordenadas })
  }

  function iniciarCadastro(origem: HTMLElement) {
    const coordenadas = selecionado?.coordenadas ?? pino
    setPino(coordenadas)
    setEtapaCadastro('posicao')
    setSairCadastro(false)
    setCadastrando(true)
    setFoco({ tipo: 'pino', coordenadas })
    abrirAba('cadastro', origem)
  }

  function mudarEtapa(etapa: EtapaCadastro) {
    moverFoco.current = true
    setEtapaCadastro(etapa)
    setFoco({ tipo: 'pino', coordenadas: pino })
    document.getElementById('conteudo-consulta')?.scrollTo(0, 0)
  }

  function encerrarCadastro() {
    setCadastrando(false)
    setPainelAberto(false)
    setSairCadastro(false)
    setAba('camadas')
    requestAnimationFrame(restaurarFoco)
  }

  function ocultarConvite() {
    dispensarConvite()
    setConviteAjuda(false)
  }

  function abrirAjuda() {
    ocultarConvite()
    setAjudaCarregada(true)
    setAjudaAberta(true)
  }

  function prepararGuia(vista: VistaGuia) {
    moverFoco.current = false
    if (vista === 'cadastro' || vista === 'cadastro-dados') {
      if (!cadastrando) iniciarCadastro(document.getElementById('abrir-ajuda')!)
      // O mesmo componente continua montado: campos, foto e protocolo não são reiniciados.
      if (etapaCadastro !== 'sucesso') setEtapaCadastro(vista === 'cadastro' ? 'posicao' : 'dados')
      setPainelAberto(true)
      return
    }
    if (cadastrando) return
    if (vista === 'mapa') setPainelAberto(false)
    else abrirAba(vista)
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-brand">
          <img src="/arqhab.png" width={72} height={72} fetchPriority="low" alt="ARQ HAB" />
          <div><h1>Mapa UNESP</h1><p>Bauru, SP</p></div>
        </div>
        <Suspense fallback={
          <div className="combobox-input" role="status">
            <Search size={17} aria-hidden="true" />
            <span className="combo-loading">Carregando busca…</span>
            <span className="icon-button combo-trigger" aria-hidden="true"><ChevronDown size={17} /></span>
          </div>
        }>
          <Busca onSelecionar={abrirLocal} lugaresAdicionais={lugaresPublicados}
            desativada={(cadastrando && etapaCadastro !== 'posicao') || (painelAberto && aba === 'revisao')} />
        </Suspense>
        <div className="consult-actions" role="group" aria-label="Controles da consulta">
          <button type="button" className="toolbar-button" disabled={cadastrando} aria-controls={painelAberto ? "painel-consulta" : undefined}
            aria-expanded={painelAberto && aba === "camadas"} onClick={(event) => alternarPainel("camadas", event.currentTarget)}>
            <Layers3 size={18} aria-hidden="true" /> Camadas
          </button>
          <button type="button" className="toolbar-button" disabled={cadastrando} aria-controls={painelAberto ? "painel-consulta" : undefined}
            aria-expanded={painelAberto && aba === "legenda"} onClick={(event) => alternarPainel("legenda", event.currentTarget)}>
            <BookOpen size={18} aria-hidden="true" /> Legenda
          </button>
          {selecionado && !cadastrando && aba !== 'revisao' && (
            <button type="button" className="toolbar-button feature-entry" aria-controls={painelAberto ? "painel-consulta" : undefined}
              aria-expanded={painelAberto && aba === "local"} onClick={(event) => alternarPainel("local", event.currentTarget)}>
              <MapPin size={18} aria-hidden="true" /> Ficha
            </button>
          )}
          <button type="button" className="toolbar-button review-entry" aria-label="Revisão" disabled={cadastrando}
            aria-expanded={painelAberto && aba === 'revisao'} onClick={(event) => alternarPainel('revisao', event.currentTarget)}>
            <ShieldCheck size={18} aria-hidden="true" /><span>Revisão</span>
          </button>
          <button type="button" id="abrir-ajuda" className="toolbar-button help-entry" aria-label="Ajuda"
            aria-haspopup="dialog" aria-expanded={ajudaAberta} onClick={abrirAjuda}>
            <CircleHelp size={18} aria-hidden="true" /><span>Ajuda</span>
          </button>
          <button type="button" id="adicionar-ponto" className="add-point-button" aria-label="Adicionar ponto" disabled={cadastrando}
            onClick={(event) => iniciarCadastro(event.currentTarget)}>
            <Plus size={19} aria-hidden="true" /><span>Adicionar ponto</span>
          </button>
        </div>
      </header>
      <main className={"workspace" + (painelAberto ? " workspace-open" : "")} aria-label="Consulta cartográfica">
        <Mapa feicoes={feicoesVisiveis} foco={foco} selecionado={selecionado}
          pino={cadastrando ? pino : painelAberto && aba === 'revisao' ? pinoRevisao : null} ajustandoPino={compactoCadastro}
          onPino={setPino}
          alturaSobreMapa={alturaSobreMapa} onSelecionar={selecionarFeicao}
          onRecorte={mostrarRecorte} onRecentrar={() => setFoco({ tipo: "inicio" })} />
        <Suspense fallback={painelAberto ? <span id="painel-consulta" className="sr-only" role="status">Carregando painel…</span> : null}>
          {painelAberto && (
            <Painel movel={movel} aba={aba} selecionado={selecionado} feicao={feicaoSelecionada}
              expandido={fichaExpandida} onExpandir={setFichaExpandida} onFechar={fecharPainel}
              onTitulo={receberTitulo} visiveis={visiveis} onAlternar={alternarCamada}
              filtros={filtros} onFiltros={setFiltros} quantidade={feicoesVisiveis.length}
              contagens={contagens} estadoPublicados={publicados.estado} onAtualizarPublicados={publicados.atualizar}
              tituloCadastro={compactoCadastro ? 'Marcar local' : etapaCadastro === 'sucesso' ? 'Cadastro concluído' : 'Novo registro'}
              compactoCadastro={compactoCadastro}>
              {cadastrando && <Cadastro pino={pino} etapa={etapaCadastro} sair={sairCadastro}
                onEtapa={mudarEtapa} onPosicao={definirPosicao} onFechar={encerrarCadastro}
                onContinuar={() => setSairCadastro(false)} />}
              {aba === 'revisao' && <Revisao onLocal={mostrarLocalRevisao} onDecisao={publicados.atualizar} />}
            </Painel>
          )}
        </Suspense>
      </main>
      {conviteAjuda && (!painelAberto || !movel) && !cadastrando && !ajudaAberta && aba !== 'revisao' && (
        <aside className="help-invitation" aria-label="Guia para novos usuários">
          <div><strong>Primeira vez no mapa?</strong><p>Conheça os passos para consultar, cadastrar e revisar.</p>
            <button type="button" className="help-invitation-link" onClick={abrirAjuda}>Ver guias de uso</button></div>
          <button type="button" className="icon-button" aria-label="Dispensar convite de ajuda" onClick={ocultarConvite}><X size={18} aria-hidden="true" /></button>
        </aside>
      )}
      {ajudaCarregada && <Suspense fallback={ajudaAberta ? <p role="status" className="help-loading">Carregando ajuda…</p> : null}>
        <Ajuda aberta={ajudaAberta} onAberta={setAjudaAberta}
          contexto={{ cadastro: cadastrando ? etapaCadastro : null, confirmandoSaida: sairCadastro }}
          onPreparar={prepararGuia} />
      </Suspense>}
    </div>
  )
}
