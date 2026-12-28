import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, Focus, Minus, Plus, ScanLine } from 'lucide-react'
import { DomEvent, Path, divIcon, geoJSON, latLngBounds, point } from 'leaflet'
import type { CSSProperties } from 'react'
import type { CircleMarker as LeafletCircleMarker, GeoJSON as LeafletGeoJSON } from 'leaflet'
import type { Feature, FeatureCollection, Geometry, MultiLineString } from 'geojson'
import referenciaUrl from '../../dados/consulta/referencia-urbana.geojson?url'
import type { LatLngTuple, LeafletEventHandlerFnMap, PathOptions } from 'leaflet'
import { CircleMarker, GeoJSON, MapContainer, Marker, Pane, Rectangle, ScaleControl, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import {
  camadaDe, coresPorDecada, limitesDaPrancha, limitesDaVista, obterDecada,
} from './dados'
import type { Coordenadas, Feicao, Lugar } from './dados'
import 'leaflet/dist/leaflet.css'

const tileUrl = import.meta.env.VITE_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

export type Foco = { tipo: 'inicio' | 'recorte' } | { tipo: 'lugar'; lugar: Lugar; feicao?: Feicao; manterZoom?: boolean }
  | { tipo: 'pino'; coordenadas: Coordenadas }
type ReferenciaUrbana = FeatureCollection<MultiLineString, { classe: string }>

function estiloReferencia(item?: Feature<Geometry, { classe?: string }>): PathOptions {
  const classe = item?.properties.classe
  if (classe === 'agua') return { color: '#9eb8ba', weight: 1.2, opacity: 0.78 }
  if (classe === 'ferrovia') return { color: '#777d70', weight: 1, dashArray: '3 3', opacity: 0.6 }
  return { color: classe === 'principal' ? '#9b856d' : '#b8b1a0', weight: classe === 'principal' ? 2 : 1.2, opacity: 0.8 }
}

type EstadoBase = 'carregando' | 'pronta' | 'parcial' | 'indisponivel'

function coordenadasDoPonto(lugar: Lugar): LatLngTuple {
  return [lugar.coordenadas[1], lugar.coordenadas[0]]
}

function Camera({ foco, alturaSobreMapa }: { foco: Foco; alturaSobreMapa: number }) {
  const mapa = useMap()

  useEffect(() => {
    const observer = new ResizeObserver(() => mapa.invalidateSize({ pan: false }))
    observer.observe(mapa.getContainer())
    return () => observer.disconnect()
  }, [mapa])

  useEffect(() => {
    if (foco.tipo === 'pino') {
      const zoom = Math.max(mapa.getZoom(), 15)
      const rodape = Math.min(alturaSobreMapa, mapa.getSize().y * 0.7)
      const centro = mapa.project([foco.coordenadas[1], foco.coordenadas[0]], zoom).add(point(0, rodape / 2))
      mapa.setView(mapa.unproject(centro, zoom), zoom, { animate: false })
      return
    }
    if (foco.tipo !== 'lugar') {
      mapa.fitBounds(foco.tipo === 'inicio' ? limitesDaVista : limitesDaPrancha, {
        padding: [20, 28], animate: false,
      })
      return
    }

    const coordenadas = coordenadasDoPonto(foco.lugar)
    const rodape = Math.min(alturaSobreMapa, mapa.getSize().y * 0.7)
    if (foco.manterZoom) {
      const zoom = mapa.getZoom()
      const centro = mapa.project(coordenadas, zoom).add(point(0, rodape / 2))
      mapa.setView(mapa.unproject(centro, zoom), zoom, { animate: false })
      return
    }

    const geometria = foco.feicao ? geoJSON(foco.feicao).getBounds() : undefined
    const limites = geometria?.isValid() ? geometria.pad(0.24) : latLngBounds(coordenadas, coordenadas)
    mapa.fitBounds(limites, {
      maxZoom: 16, paddingTopLeft: [24, 42], paddingBottomRight: [24, rodape + 24], animate: false,
    })
  }, [foco, alturaSobreMapa, mapa])

  return null
}

const iconePino = divIcon({
  className: 'registration-pin',
  html: '<span></span>',
  iconSize: [32, 42],
  iconAnchor: [16, 42],
})

function PinoCadastro({ pino, ajustando, onPino }: {
  pino: Coordenadas; ajustando: boolean; onPino: (pino: Coordenadas) => void
}) {
  const marcador = useRef<import('leaflet').Marker>(null)
  const mapa = useMapEvents({
    click(event) { if (ajustando) onPino([event.latlng.lng, event.latlng.lat]) },
  })
  useEffect(() => {
    const elemento = marcador.current?.getElement()
    if (!elemento) return
    elemento.setAttribute('aria-label', 'Pino do novo registro')
    const mover = (event: KeyboardEvent) => {
      const passos: Record<string, [number, number]> = {
        ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8],
      }
      const passo = passos[event.key]
      if (!ajustando || !passo) return
      event.preventDefault()
      event.stopPropagation()
      const posicao = mapa.latLngToContainerPoint([pino[1], pino[0]]).add(point(...passo))
      const nova = mapa.containerPointToLatLng(posicao)
      onPino([nova.lng, nova.lat])
    }
    elemento.addEventListener('keydown', mover)
    return () => elemento.removeEventListener('keydown', mover)
  }, [mapa, pino, ajustando, onPino])
  return <Marker ref={marcador} position={[pino[1], pino[0]]} icon={iconePino} draggable={ajustando}
    eventHandlers={{ dragend: () => {
      const local = marcador.current?.getLatLng()
      if (local) onPino([local.lng, local.lat])
    } }} />
}

function Controles({ onRecorte, onRecentrar }: { onRecorte: () => void; onRecentrar: () => void }) {
  const mapa = useMap()
  const controles = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (controles.current) DomEvent.disableClickPropagation(controles.current)
  }, [])

  return (
    <div className="map-controls" ref={controles} role="group" aria-label="Navegação do mapa">
      <button type="button" className="recorte-button" onClick={onRecorte}>
        <ScanLine size={16} aria-hidden="true" /> Recorte da prancha
      </button>
      <div className="map-tools">
        <div className="zoom-buttons">
          <button type="button" onClick={() => mapa.zoomIn()} aria-label="Aproximar" title="Aproximar"><Plus size={19} /></button>
          <button type="button" onClick={() => mapa.zoomOut()} aria-label="Afastar" title="Afastar"><Minus size={19} /></button>
        </div>
        <button type="button" onClick={onRecentrar} aria-label="Voltar à vista de Bauru" title="Voltar à vista de Bauru"><Focus size={19} /></button>
      </div>
    </div>
  )
}

function corDaFeicao(feicao: Feicao) {
  const { categoria, ano_implantacao } = feicao.properties
  return categoria === 'Habitação'
    ? coresPorDecada[obterDecada(ano_implantacao)] ?? camadaDe(categoria).cor
    : camadaDe(categoria).cor
}

function FeicaoNoMapa({ feicao, selecionada, onSelecionar }: {
  feicao: Feicao
  selecionada: boolean
  onSelecionar: (feicao: Feicao) => void
}) {
  const cor = corDaFeicao(feicao)
  const marcador = useRef<LeafletCircleMarker>(null)
  const vetor = useRef<LeafletGeoJSON>(null)
  const abrir = () => onSelecionar(feicao)

  useEffect(() => {
    const caminhos = [marcador.current, ...(vetor.current?.getLayers() ?? [])]
      .filter((camada): camada is Path => camada instanceof Path)
    const elementos = caminhos.map((caminho) => caminho.getElement()).filter((el) => el != null)
    const abrirPeloTeclado = (event: Event) => {
      if (!(event instanceof KeyboardEvent) || !['Enter', ' '].includes(event.key)) return
      event.preventDefault()
      event.stopPropagation()
      onSelecionar(feicao)
    }
    for (const elemento of elementos) {
      elemento.setAttribute('tabindex', '0')
      elemento.setAttribute('role', 'button')
      elemento.setAttribute('aria-label', feicao.properties.nome)
      elemento.setAttribute('aria-pressed', String(selecionada))
      elemento.classList.add('feicao-interativa')
      elemento.addEventListener('keydown', abrirPeloTeclado)
    }
    return () => elementos.forEach((elemento) => elemento.removeEventListener('keydown', abrirPeloTeclado))
  }, [feicao, onSelecionar, selecionada])

  const geometry = feicao.geometry
  const aproximada = feicao.properties.status_validacao === 'validar_contorno'

  if (geometry.type === 'Point') {
    return (
      <CircleMarker ref={marcador} center={[geometry.coordinates[1], geometry.coordinates[0]]}
        radius={selecionada ? 10 : 7}
        pathOptions={{ color: '#fff', weight: 2.5, fillColor: cor, fillOpacity: 1, className: 'feicao-ponto' }}
        eventHandlers={{ click: abrir }} />
    )
  }
  const estilo: PathOptions = {
    color: cor, fillColor: cor, opacity: 1, fillOpacity: selecionada ? 0.4 : 0.28,
    weight: selecionada ? 4 : geometry.type === 'LineString' ? 3 : 2,
    dashArray: aproximada ? '6 4' : undefined,
  }

  return <GeoJSON ref={vetor} data={feicao} style={estilo} eventHandlers={{ click: abrir }} />
}

type MapaProps = {
  feicoes: Feicao[]
  foco: Foco
  selecionado: Lugar | null
  onSelecionar: (feicao: Feicao) => void
  onRecentrar: () => void
  onRecorte: () => void
  alturaSobreMapa: number
  pino?: Coordenadas | null
  ajustandoPino?: boolean
  onPino?: (pino: Coordenadas) => void
}

export default function Mapa({ feicoes, foco, selecionado, alturaSobreMapa, onSelecionar, onRecorte, onRecentrar,
  pino, ajustandoPino = false, onPino }: MapaProps) {
  const [estado, setEstado] = useState<EstadoBase>('carregando')
  const [revisaoTiles, setRevisaoTiles] = useState(0)
  const [referencia, setReferencia] = useState<ReferenciaUrbana | null>(null)

  useEffect(() => {
    if (referencia || estado === 'pronta') return
    const controller = new AbortController()
    const obterReferencia = () => {
      fetch(referenciaUrl, { signal: controller.signal, priority: 'low' }).then(async (resposta) => {
        if (resposta.ok) setReferencia(await resposta.json() as ReferenciaUrbana)
      }).catch(() => {
        // As camadas temáticas continuam disponíveis se o arquivo de referência falhar.
      })
    }
    const atraso = estado === 'carregando' ? 950 : 0
    const timer = window.setTimeout(obterReferencia, atraso)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [estado, referencia])
  const tiles = useRef({ carregados: 0, falhas: 0 })
  const handlers: LeafletEventHandlerFnMap = useMemo(() => ({
    loading() {
      tiles.current = { carregados: 0, falhas: 0 }
      setEstado('carregando')
    },
    tileload() { tiles.current.carregados += 1 },
    tileerror() { tiles.current.falhas += 1 },
    load() {
      const { carregados, falhas } = tiles.current
      if (falhas === 0) {
        setEstado('pronta')
        if (!performance.getEntriesByName('mapa-consulta-pronto').length) {
          performance.mark('mapa-consulta-pronto')
        }
      } else setEstado(carregados > 0 ? 'parcial' : 'indisponivel')
    },
  }), [])

  return (
    <section className="map-area" aria-label="Mapa interativo de Bauru" data-mapa-base={estado}
      style={{ "--altura-painel": alturaSobreMapa + "px" } as CSSProperties}>
      <MapContainer id="mapa-navegavel" bounds={limitesDaVista} boundsOptions={{ padding: [20, 28] }} zoomControl={false} attributionControl={false}
        minZoom={9} maxZoom={19} fadeAnimation={false} className="map-canvas">
        {referencia && estado !== 'pronta' && (
          <Pane name="referencia-urbana" style={{ zIndex: 180 }}>
            <GeoJSON data={referencia} style={estiloReferencia} interactive={false} />
          </Pane>
        )}
        <TileLayer key={revisaoTiles} url={tileUrl} maxZoom={19} maxNativeZoom={19}
          updateWhenIdle keepBuffer={1} eventHandlers={handlers} />
        <Rectangle bounds={limitesDaPrancha} interactive={false}
          pathOptions={{ color: '#365a4c', weight: 1.5, dashArray: '7 6', fill: false, opacity: 0.72 }} />
        {feicoes.map((feicao) => (
          <FeicaoNoMapa key={feicao.id} feicao={feicao} selecionada={selecionado?.feicao_id === feicao.id}
            onSelecionar={pino ? () => {
              if (ajustandoPino && onPino && feicao.geometry.type === 'Point') {
                onPino(feicao.geometry.coordinates as Coordenadas)
              }
            } : onSelecionar} />
        ))}
        {pino && onPino && <PinoCadastro pino={pino} ajustando={ajustandoPino} onPino={onPino} />}
        {selecionado && !selecionado.feicao_id && (
          <CircleMarker center={coordenadasDoPonto(selecionado)} radius={9}
            pathOptions={{ color: '#fff', weight: 2.5, fillColor: '#204b42', fillOpacity: 1 }} />
        )}
        <Camera foco={foco} alturaSobreMapa={alturaSobreMapa} />
        <Controles onRecorte={onRecorte} onRecentrar={onRecentrar} />
        <ScaleControl position="bottomleft" imperial={false} />
      </MapContainer>
      <div className="map-attribution"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></div>
      {(estado === 'indisponivel' || estado === 'parcial') && (
        <div className="basemap-alert" role="status">
          <AlertCircle size={17} aria-hidden="true" />
          <span>{estado === 'parcial'
            ? 'Parte do mapa-base não carregou.'
            : 'Mapa-base indisponível. A busca e as camadas continuam disponíveis.'}</span>
          <button type="button" onClick={() => {
            setEstado('carregando')
            setRevisaoTiles((n) => n + 1)
          }}>Tentar novamente</button>
        </div>
      )}
    </section>
  )
}
