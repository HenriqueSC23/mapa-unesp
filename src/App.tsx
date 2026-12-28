import { lazy, Suspense, useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { BookOpen, ChevronDown, Layers3, MapPin, Plus, Search } from 'lucide-react'
import Mapa from './mapa/Mapa'
import type { Foco } from './mapa/Mapa'
import type { Aba } from './mapa/Painel'
import { camadasIniciais, exibirFeicao, feicoes, feicoesPorId, gavetaCompacta, gavetaExpandida, lugaresDaPrancha } from './mapa/dados'
import type { Categoria, Coordenadas, Feicao, FiltrosHabitacao, Lugar } from './mapa/dados'
import type { EtapaCadastro } from './cadastro/Cadastro'

const Busca = lazy(() => import('./mapa/Busca'))
const Painel = lazy(() => import('./mapa/Painel'))
const Cadastro = lazy(() => import('./cadastro/Cadastro'))

const filtrosIniciais: FiltrosHabitacao = { decada: '', programa: '' }
const consultaEstreita = '(max-width: 760px)'
const telaEstreita = () => window.matchMedia(consultaEstreita).matches
const alturaJanela = () => window.innerHeight

function observarJanela(atualizar: () => void) {
  window.addEventListener('resize', atualizar)
  return () => window.removeEventListener('resize', atualizar)
}

export default function App() {
  const [aba, setAba] = useState<Aba>('camadas')
  const movel = useSyncExternalStore(observarJanela, telaEstreita)
  const altura = useSyncExternalStore(observarJanela, alturaJanela)
  const [painelAberto, setPainelAberto] = useState(() => !telaEstreita())
  const [fichaExpandida, setFichaExpandida] = useState(false)
  const [visiveis, setVisiveis] = useState(() => new Set<Categoria>(camadasIniciais))
  const [filtros, setFiltros] = useState<FiltrosHabitacao>(filtrosIniciais)
  const [selecionado, setSelecionado] = useState<Lugar | null>(null)
  const [foco, setFoco] = useState<Foco>({ tipo: 'inicio' })
  const [cadastrando, setCadastrando] = useState(false)
  const [etapaCadastro, setEtapaCadastro] = useState<EtapaCadastro>('posicao')
  const [sairCadastro, setSairCadastro] = useState(false)
  const [pino, setPino] = useState<Coordenadas>([-49.1004, -22.3163])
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
  const feicoesVisiveis = useMemo(() => feicoes.filter((item) => exibirFeicao(item, visiveis, filtros)), [visiveis, filtros])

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
    const lugar = lugaresDaPrancha.find((item) => item.feicao_id === feicao.id)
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
          <Busca onSelecionar={abrirLocal} desativada={cadastrando && etapaCadastro !== 'posicao'} />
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
          {selecionado && !cadastrando && (
            <button type="button" className="toolbar-button" aria-controls={painelAberto ? "painel-consulta" : undefined}
              aria-expanded={painelAberto && aba === "local"} onClick={(event) => alternarPainel("local", event.currentTarget)}>
              <MapPin size={18} aria-hidden="true" /> Ficha
            </button>
          )}
          <button type="button" id="adicionar-ponto" className="add-point-button" aria-label="Adicionar ponto" disabled={cadastrando}
            onClick={(event) => iniciarCadastro(event.currentTarget)}>
            <Plus size={19} aria-hidden="true" /><span>Adicionar ponto</span>
          </button>
        </div>
      </header>
      <main className={"workspace" + (painelAberto ? " workspace-open" : "")} aria-label="Consulta cartográfica">
        <Mapa feicoes={feicoesVisiveis} foco={foco} selecionado={selecionado}
          pino={cadastrando ? pino : null} ajustandoPino={compactoCadastro}
          onPino={setPino}
          alturaSobreMapa={alturaSobreMapa} onSelecionar={selecionarFeicao}
          onRecorte={mostrarRecorte} onRecentrar={() => setFoco({ tipo: "inicio" })} />
        <Suspense fallback={null}>
          {painelAberto && (
            <Painel movel={movel} aba={aba} selecionado={selecionado} feicao={feicaoSelecionada}
              expandido={fichaExpandida} onExpandir={setFichaExpandida} onFechar={fecharPainel}
              onTitulo={receberTitulo} visiveis={visiveis} onAlternar={alternarCamada}
              filtros={filtros} onFiltros={setFiltros} quantidade={feicoesVisiveis.length}
              tituloCadastro={compactoCadastro ? 'Marcar local' : etapaCadastro === 'sucesso' ? 'Cadastro concluído' : 'Novo registro'}
              compactoCadastro={compactoCadastro}>
              {cadastrando && <Cadastro pino={pino} etapa={etapaCadastro} sair={sairCadastro}
                onEtapa={mudarEtapa} onPosicao={definirPosicao} onFechar={encerrarCadastro}
                onContinuar={() => setSairCadastro(false)} />}
            </Painel>
          )}
        </Suspense>
      </main>
    </div>
  )
}
