import { Dialog } from '@base-ui/react/dialog'
import { Drawer } from '@base-ui/react/drawer'
import { BookOpen, ChevronDown, ChevronUp, ExternalLink, Info, Layers3, MapPin, SlidersHorizontal, X } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import {
  camadaDe, camadas, contagemPorCamada, coresPorDecada, gavetaCompacta, gavetaExpandida, linkDaFonte, obterDecada,
} from './dados'
import type { Categoria, Feicao, FiltrosHabitacao, Fonte, Lugar } from './dados'

export type Aba = 'camadas' | 'legenda' | 'local'
const alturasGaveta = [gavetaCompacta, gavetaExpandida]

export function Simbolo({ nome }: { nome: Categoria }) {
  const camada = camadaDe(nome)
  return <span className={'layer-symbol ' + camada.simbolo} style={{ color: camada.cor }} aria-hidden="true" />
}

function CamadaControle({ nome, marcada, onAlternar }: {
  nome: Categoria; marcada: boolean; onAlternar: (nome: Categoria) => void
}) {
  const quantidade = contagemPorCamada.get(nome) ?? 0
  return (
    <label className="layer-row">
      <Simbolo nome={nome} />
      <span className="layer-name">{nome}</span>
      <span className="layer-count" aria-hidden="true">{quantidade}</span>
      <input type="checkbox" checked={marcada} onChange={() => onAlternar(nome)} />
    </label>
  )
}

export function ControlesCamadas({ visiveis, onAlternar, filtros, onFiltros, quantidade }: {
  visiveis: ReadonlySet<Categoria>
  onAlternar: (nome: Categoria) => void
  filtros: FiltrosHabitacao
  onFiltros: (filtros: FiltrosHabitacao) => void
  quantidade: number
}) {
  return (
    <>
      <div className="layers-heading">
        <h3>Visibilidade</h3>
        <span className="subtle-number" role="status">{quantidade} {quantidade === 1 ? "feição visível" : "feições visíveis"}</span>
      </div>
      <div className="layer-list" role="group" aria-label="Camadas disponíveis">
        {camadas.filter(({ nome }) => contagemPorCamada.get(nome)).map(({ nome }) => (
          <CamadaControle key={nome} nome={nome} marcada={visiveis.has(nome)} onAlternar={onAlternar} />
        ))}
      </div>
      <fieldset className="housing-filters">
        <legend><SlidersHorizontal size={15} aria-hidden="true" /> Filtros de habitação</legend>
        <label>Década
          <select id="filtro-decada" value={filtros.decada} onChange={(event) => onFiltros({ ...filtros, decada: event.target.value })}>
            <option value="">Todas</option>
            {Object.keys(coresPorDecada).map((decada) => <option key={decada} value={decada}>Anos {decada}</option>)}
          </select>
        </label>
        <label>Programa
          <select id="filtro-programa" value={filtros.programa} onChange={(event) => onFiltros({ ...filtros, programa: event.target.value })}>
            <option value="">Todos</option>
            <option>COHAB</option>
            <option>INOCOOP</option>
            <option>MCMV</option>
          </select>
        </label>
      </fieldset>
      {(filtros.decada || filtros.programa) && (
        <div className="active-filters" role="group" aria-label="Filtros ativos">
          {(['decada', 'programa'] as const).filter((chave) => filtros[chave]).map((chave) => {
            const valor = chave === 'decada' ? 'Anos ' + filtros.decada : filtros.programa
            return <button key={chave} type="button" aria-label={`Remover filtro ${valor}`} onClick={() => {
              onFiltros({ ...filtros, [chave]: '' })
              document.getElementById(chave === 'decada' ? 'filtro-decada' : 'filtro-programa')?.focus()
            }}>{valor}<X size={14} aria-hidden="true" /></button>
          })}
        </div>
      )}
      <details className="pending-layers">
        <summary>Levantamento pendente <ChevronDown size={16} aria-hidden="true" /></summary>
        <ul>{camadas.filter(({ nome }) => !contagemPorCamada.get(nome)).map(({ nome }) => <li key={nome}>{nome}</li>)}</ul>
      </details>
    </>
  )
}

export function Legenda() {
  return (
    <>
      <h3 className="legend-heading">Símbolos e limites</h3>
      <ul className="legend-list">
        {camadas.filter(({ nome }) => contagemPorCamada.get(nome)).map(({ nome }) => (
          <li key={nome}><Simbolo nome={nome} />{nome}</li>
        ))}
        <li><span className="layer-symbol recorte" aria-hidden="true" />Recorte da prancha</li>
        <li><span className="layer-symbol limite" aria-hidden="true" />Contorno aproximado</li>
      </ul>
      <div className="legend-decades">
        <h3>Décadas de implantação</h3>
        <ul className="legend-list">
          {Object.entries(coresPorDecada).map(([ano, cor]) => (
            <li key={ano}><span className="layer-symbol area" style={{ color: cor }} aria-hidden="true" />Anos {ano}</li>
          ))}
        </ul>
        <p>Cores indicativas enquanto a legenda da prancha está em validação.</p>
      </div>
    </>
  )
}

function Fontes({ fontes }: { fontes: Fonte[] }) {
  return (
    <details className="feature-sources">
      <summary>Fontes cartográficas <ChevronDown size={16} aria-hidden="true" /></summary>
      <ul>{fontes.map((fonte) => (
        <li key={fonte.url}><a href={linkDaFonte(fonte)} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={13} aria-hidden="true" /></a></li>
      ))}</ul>
    </details>
  )
}

export function Ficha({ selecionado, feicao }: { selecionado: Lugar; feicao?: Feicao }) {
  const item = feicao?.properties
  const osm = selecionado.id.match(/^osm-(way|node|relation)-(\d+)$/)
  const fontes = item?.fontes ?? selecionado.fontes ?? (osm
    ? [{ nome: 'OpenStreetMap', url: 'https://www.openstreetmap.org/' + osm[1] + '/' + osm[2] }]
    : [])
  return (
    <article className="feature-detail" aria-labelledby="titulo-consulta">
      {item?.status_validacao === "validar_contorno" && (
        <p className="approximation"><Info size={15} aria-hidden="true" />Contorno aproximado</p>
      )}
      <dl className="feature-info">
        {item?.endereco && <><dt>Endereço</dt><dd>{item.endereco}</dd></>}
        {item?.ano_implantacao && <><dt>Implantação</dt><dd>{item.ano_implantacao} · Anos {obterDecada(item.ano_implantacao)}</dd></>}
        {item?.programa && <><dt>Programa</dt><dd>{item.programa}</dd></>}
        {item?.numero_prancha && <><dt>Número na prancha</dt><dd>{item.numero_prancha}</dd></>}
        {item?.escopo_geometria && <><dt>Trecho</dt><dd>{item.escopo_geometria}</dd></>}
        {selecionado.dentro_recorte_prancha !== undefined && (
          <><dt>Cobertura</dt><dd>{selecionado.dentro_recorte_prancha ? "No recorte da prancha" : "Fora do recorte da prancha"}</dd></>
        )}
        <dt>Precisão da localização</dt>
        <dd>{item?.precisao ?? 'Ponto de referência do índice de busca.'}</dd>
      </dl>
      {fontes.length > 0 && <Fontes fontes={fontes} />}
    </article>
  )
}

export default function Painel({ movel, aba, selecionado, feicao, expandido, onExpandir, onFechar,
  onTitulo, visiveis, onAlternar, filtros, onFiltros, quantidade }: {
  movel: boolean
  aba: Aba
  selecionado: Lugar | null
  feicao?: Feicao
  expandido: boolean
  onExpandir: (expandido: boolean) => void
  onFechar: () => void
  onTitulo: (titulo: HTMLHeadingElement | null) => void
  visiveis: ReadonlySet<Categoria>
  onAlternar: (nome: Categoria) => void
  filtros: FiltrosHabitacao
  onFiltros: (filtros: FiltrosHabitacao) => void
  quantidade: number
}) {
  const conteudo = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (conteudo.current) conteudo.current.scrollTop = 0
  }, [aba, selecionado])

  const titulo = aba === 'legenda' ? 'Legenda' : aba === 'local' ? selecionado?.nome : 'Camadas do mapa'
  const Icone = aba === 'legenda' ? BookOpen : aba === 'local' ? MapPin : Layers3
  const Titulo = movel ? Drawer.Title : Dialog.Title
  const Descricao = movel ? Drawer.Description : Dialog.Description
  const Fechar = movel ? Drawer.Close : Dialog.Close
  const cabecalho = (
    <div className="panel-header">
      <div className="panel-heading">
        <span className="panel-icon"><Icone size={19} aria-hidden="true" /></span>
        <Titulo key={titulo} ref={onTitulo} id="titulo-consulta" tabIndex={-1}>{titulo}</Titulo>
        <div className="panel-actions">
          {movel && aba === "local" && (
            <button type="button" className="icon-button" aria-expanded={expandido} aria-controls="conteudo-consulta"
              aria-label={expandido ? "Recolher detalhes" : "Expandir detalhes"} onClick={() => onExpandir(!expandido)}>
              {expandido ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronUp size={18} aria-hidden="true" />}
            </button>
          )}
          <Fechar className="icon-button" aria-label={movel ? "Ocultar painel" : aba === "local" ? "Fechar ficha" : "Fechar painel"}>
            <X size={17} aria-hidden="true" />
          </Fechar>
        </div>
      </div>
      {aba === "camadas" && <Descricao>Amostra da prancha e locais de referência fora do recorte.</Descricao>}
      {aba === "local" && <Descricao>{selecionado?.tipo}</Descricao>}
    </div>
  )
  const mudarAbertura = (valor: boolean) => { if (!valor) onFechar() }
  const painel = aba === 'local' && selecionado
    ? <Ficha selecionado={selecionado} feicao={feicao} />
    : aba === 'legenda' ? <Legenda /> : (
      <ControlesCamadas visiveis={visiveis} onAlternar={onAlternar}
        filtros={filtros} onFiltros={onFiltros} quantidade={quantidade} />
    )

  if (movel) {
    const compacto = aba === 'local' && !expandido
    return (
      <Drawer.Root open onOpenChange={mudarAbertura} modal={false} disablePointerDismissal
        snapPoints={alturasGaveta} snapPoint={compacto ? gavetaCompacta : gavetaExpandida}
        onSnapPointChange={(valor) => { if (aba === 'local' && valor !== null) onExpandir(valor === gavetaExpandida) }}>
        <Drawer.Portal>
          <Drawer.Viewport className="drawer-viewport">
            <Drawer.Popup id="painel-consulta" className="inspector drawer" data-compacto={compacto}
              initialFocus={false} finalFocus={false}>
              <div className="drawer-handle" aria-hidden="true"><span /></div>
              {cabecalho}
              <Drawer.Content id="conteudo-consulta" ref={conteudo} className="panel-body">{painel}</Drawer.Content>
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.Root>
    )
  }

  return (
    <Dialog.Root open onOpenChange={mudarAbertura} modal={false} disablePointerDismissal>
      <Dialog.Portal>
        <Dialog.Popup id="painel-consulta" className="inspector sheet" initialFocus={false} finalFocus={false}>
          {cabecalho}
          <div id="conteudo-consulta" ref={conteudo} className="panel-body">{painel}</div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
