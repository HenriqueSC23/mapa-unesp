import { Dialog } from '@base-ui/react/dialog'
import { Drawer } from '@base-ui/react/drawer'
import { Select } from '@base-ui/react/select'
import {
  Check, ChevronDown, ChevronUp, Cross, ExternalLink, GraduationCap, Hash,
  House, Info, LocateFixed, MapPin, Route, ScanLine, Trees, Waves, X, RefreshCw, NotebookPen, CalendarDays,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import {
  camadaDe, camadas, coresPorDecada, gavetaCompacta, gavetaExpandida, linkDaFonte, obterDecada,
} from './dados'
import type { Categoria, Feicao, FiltrosHabitacao, Fonte, Lugar } from './dados'
import type { EstadoPublicados } from './usePublicados'
import FotoRegistro from './FotoRegistro'

export type Aba = 'camadas' | 'legenda' | 'local' | 'cadastro' | 'revisao'
const alturasGaveta = [gavetaCompacta, gavetaExpandida]
const iconesCamadas: Partial<Record<Categoria, LucideIcon>> = {
  Habitação: House,
  Educação: GraduationCap,
  Saúde: Cross,
  'Espaços públicos': Trees,
  Hidrografia: Waves,
  'Sistema viário': Route,
}
const decadas = [
  { value: '', label: 'Todas' },
  ...Object.keys(coresPorDecada).map((ano) => ({ value: ano, label: 'Anos ' + ano })),
]
const programas = [
  { value: '', label: 'Todos' },
  ...['COHAB', 'INOCOOP', 'MCMV'].map((nome) => ({ value: nome, label: nome })),
]

function IconeCamada({ nome }: { nome: Categoria }) {
  const Icone = iconesCamadas[nome] ?? MapPin
  return <Icone size={20} color={camadaDe(nome).cor} aria-hidden="true" />
}

function CamadaControle({ nome, marcada, onAlternar, quantidade }: {
  nome: Categoria; marcada: boolean; onAlternar: (nome: Categoria) => void; quantidade: number
}) {
  return (
    <label className="layer-row">
      <IconeCamada nome={nome} />
      <span className="layer-name">{nome}</span>
      <span className="layer-count" aria-hidden="true">{quantidade}</span>
      <input type="checkbox" checked={marcada} onChange={() => onAlternar(nome)} />
      <span className="layer-switch" aria-hidden="true"><Check size={13} strokeWidth={3} /></span>
    </label>
  )
}

export function CampoSelect({ id, titulo, opcoes, valor, onAlterar, erro, desativado }: {
  id: string
  titulo: string
  opcoes: { value: string; label: string }[]
  valor: string
  onAlterar: (valor: string) => void
  erro?: string
  desativado?: boolean
}) {
  return (
    <div className="housing-field">
      <Select.Root items={opcoes} value={valor} disabled={desativado} onValueChange={(novo) => onAlterar(novo ?? '')}>
        <Select.Label className="filter-label">{titulo}</Select.Label>
        <Select.Trigger id={id} className="filter-trigger" data-filtrado={!!valor}
          aria-invalid={Boolean(erro)} aria-describedby={erro ? id + '-erro' : undefined}>
          <Select.Value />
          <Select.Icon><ChevronDown size={16} aria-hidden="true" /></Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner className="filter-positioner" sideOffset={6} alignItemWithTrigger={false}>
            <Select.Popup className="filter-popup">
              <Select.List className="filter-list" aria-label={titulo}>
                {opcoes.map(({ value, label }) => (
                  <Select.Item key={value} value={value} className="filter-option">
                    <Select.ItemText>{label}</Select.ItemText>
                    <Select.ItemIndicator><Check size={16} strokeWidth={2.5} aria-hidden="true" /></Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      {erro && <span id={id + '-erro'} className="field-error">{erro}</span>}
    </div>
  )
}

export function ControlesCamadas({ visiveis, onAlternar, filtros, onFiltros, quantidade, contagens, estadoPublicados, onAtualizarPublicados }: {
  visiveis: ReadonlySet<Categoria>
  onAlternar: (nome: Categoria) => void
  filtros: FiltrosHabitacao
  onFiltros: (filtros: FiltrosHabitacao) => void
  quantidade: number
  contagens: ReadonlyMap<Categoria, number>
  estadoPublicados: EstadoPublicados
  onAtualizarPublicados: () => void
}) {
  return (
    <>
      <div className="layers-heading">
        <h3>Visibilidade</h3>
        <span className="subtle-number" role="status">{quantidade} {quantidade === 1 ? "feição visível" : "feições visíveis"}</span>
      </div>
      <div className="layer-list" role="group" aria-label="Camadas disponíveis">
        {camadas.filter(({ nome }) => contagens.get(nome)).map(({ nome }) => (
          <CamadaControle key={nome} nome={nome} marcada={visiveis.has(nome)} onAlternar={onAlternar} quantidade={contagens.get(nome) ?? 0} />
        ))}
      </div>
      <div className="housing-filters" role="group" aria-labelledby="titulo-filtros">
        <h3 id="titulo-filtros">Filtros de habitação</h3>
        <CampoSelect id="filtro-decada" titulo="Década" opcoes={decadas} valor={filtros.decada}
          onAlterar={(decada) => onFiltros({ ...filtros, decada })} />
        <CampoSelect id="filtro-programa" titulo="Programa" opcoes={programas} valor={filtros.programa}
          onAlterar={(programa) => onFiltros({ ...filtros, programa })} />
      </div>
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
        <ul>{camadas.filter(({ nome }) => !contagens.get(nome)).map(({ nome }) => <li key={nome}>{nome}</li>)}</ul>
      </details>
      <section className="public-records-state">
        <div className="layers-heading"><h3>Registros de campo</h3>
          <button type="button" className="icon-button" aria-label="Atualizar pontos aprovados" onClick={onAtualizarPublicados}>
            <RefreshCw size={17} aria-hidden="true" />
          </button>
        </div>
        <p role="status" className="panel-note">{estadoPublicados === 'carregando' ? 'Atualizando registros aprovados…'
          : estadoPublicados === 'erro' ? 'Não foi possível atualizar os registros de campo. Tente novamente.'
            : estadoPublicados === 'indisponivel' ? 'A consulta aos registros de campo ainda não está configurada.'
              : 'Os pontos aprovados aparecem nas respectivas camadas.'}</p>
      </section>
    </>
  )
}

export function Legenda({ contagens }: { contagens: ReadonlyMap<Categoria, number> }) {
  const formas = { ponto: 'Ponto', area: 'Área', linha: 'Linha' }
  return (
    <>
      <div className="layers-heading">
        <h3>Camadas</h3>
        <span className="subtle-number">No mapa</span>
      </div>
      <ul className="legend-list" aria-label="Símbolos das camadas">
        {camadas.filter(({ nome }) => contagens.get(nome)).map(({ nome, simbolo, cor }) => (
          <li key={nome} className="legend-row">
            <IconeCamada nome={nome} />
            <span className="layer-name">{nome}</span>
            <span className="legend-shape">{formas[simbolo]}</span>
            <span className={'layer-symbol ' + simbolo} style={{ color: cor }} aria-hidden="true" />
          </li>
        ))}
      </ul>
      <section className="legend-limits">
        <h3>Limites</h3>
        <ul className="legend-list">
          <li>Recorte da prancha<span className="layer-symbol recorte" aria-hidden="true" /></li>
          <li>Contorno aproximado<span className="layer-symbol limite" aria-hidden="true" /></li>
        </ul>
      </section>
      <p className="panel-note"><NotebookPen size={16} aria-hidden="true" />Contribuições de campo são pontos nas cores de cada categoria.</p>
      <section className="legend-decades">
        <h3>Décadas de implantação</h3>
        <ul className="legend-list">
          {Object.entries(coresPorDecada).map(([ano, cor]) => (
            <li key={ano}><span className="layer-symbol area" style={{ color: cor }} aria-hidden="true" />Anos {ano}</li>
          ))}
        </ul>
        <p className="panel-note"><Info size={16} aria-hidden="true" />As cores dos conjuntos são provisórias até a validação da legenda da prancha.</p>
      </section>
    </>
  )
}

function Fontes({ fontes }: { fontes: Fonte[] }) {
  return (
    <details className="feature-sources">
      <summary>Fontes cartográficas <ChevronDown size={16} aria-hidden="true" /></summary>
      <ul>{fontes.map((fonte) => (
        <li key={fonte.url}><a href={linkDaFonte(fonte)} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={16} aria-hidden="true" /></a></li>
      ))}</ul>
    </details>
  )
}

function DadoLocal({ icone: Icone, titulo, valor }: { icone: LucideIcon; titulo: string; valor: string }) {
  return (
    <div className="feature-row">
      <dt><Icone size={18} aria-hidden="true" />{titulo}</dt>
      <dd>{valor}</dd>
    </div>
  )
}

export function Ficha({ selecionado, feicao }: { selecionado: Lugar; feicao?: Feicao }) {
  const item = feicao?.properties
  const registro = item?.registro_campo
  const osm = selecionado.id.match(/^osm-(way|node|relation)-(\d+)$/)
  const fontes = item?.fontes ?? selecionado.fontes ?? (osm
    ? [{ nome: 'OpenStreetMap', url: 'https://www.openstreetmap.org/' + osm[1] + '/' + osm[2] }]
    : [])
  return (
    <article className="feature-detail" aria-labelledby="titulo-consulta">
      {registro && <p className="field-record-origin"><NotebookPen size={16} aria-hidden="true" />Contribuição de campo aprovada</p>}
      {item?.status_validacao === 'validar_contorno' && (
        <p className="approximation"><span className="layer-symbol limite" aria-hidden="true" />Contorno aproximado</p>
      )}
      {(item?.ano_implantacao || item?.programa) && (
        <dl className="housing-summary">
          {item.ano_implantacao && (
            <div>
              <dt>Implantação</dt>
              <dd>{item.ano_implantacao} · Anos {obterDecada(item.ano_implantacao)}</dd>
            </div>
          )}
          {item.programa && <div><dt>Programa</dt><dd>{item.programa}</dd></div>}
        </dl>
      )}
      <dl className="feature-info">
        {registro?.observacao && <DadoLocal icone={NotebookPen} titulo="Observação" valor={registro.observacao} />}
        {registro && <DadoLocal icone={NotebookPen} titulo="Origem" valor={registro.origem === 'morador'
          ? 'Relato de morador' : registro.origem === 'turma' ? 'Observação da turma' : 'Contribuição de campo'} />}
        {registro && <DadoLocal icone={CalendarDays} titulo="Registro de campo" valor={new Date(registro.enviado_em).toLocaleDateString('pt-BR')} />}
        {item?.endereco && <DadoLocal icone={MapPin} titulo="Endereço" valor={item.endereco} />}
        {item?.numero_prancha && <DadoLocal icone={Hash} titulo="Número na prancha" valor={String(item.numero_prancha)} />}
        {item?.escopo_geometria && <DadoLocal icone={Route} titulo="Trecho" valor={item.escopo_geometria} />}
        {selecionado.dentro_recorte_prancha !== undefined && (
          <DadoLocal icone={ScanLine} titulo="Cobertura"
            valor={selecionado.dentro_recorte_prancha ? 'No recorte da prancha' : 'Fora do recorte da prancha'} />
        )}
        <DadoLocal icone={LocateFixed} titulo="Precisão da localização"
          valor={item?.precisao ?? 'Ponto de referência do índice de busca.'} />
      </dl>
      {fontes.length > 0 && <Fontes fontes={fontes} />}
      {registro?.foto_caminho && <FotoRegistro key={registro.id} caminho={registro.foto_caminho} />}
    </article>
  )
}

export default function Painel({ movel, aba, selecionado, feicao, expandido, onExpandir, onFechar,
  onTitulo, visiveis, onAlternar, filtros, onFiltros, quantidade, children, tituloCadastro, compactoCadastro,
  contagens, estadoPublicados, onAtualizarPublicados }: {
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
  children?: ReactNode
  tituloCadastro?: string
  compactoCadastro?: boolean
  contagens: ReadonlyMap<Categoria, number>
  estadoPublicados: EstadoPublicados
  onAtualizarPublicados: () => void
}) {
  const conteudo = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (conteudo.current) conteudo.current.scrollTop = 0
  }, [aba, selecionado, expandido])

  const titulo = aba === 'revisao' ? 'Revisão de registros' : aba === 'cadastro' ? tituloCadastro : aba === 'legenda' ? 'Legenda do mapa' : aba === 'local' ? selecionado?.nome : 'Camadas do mapa'
  const Titulo = movel ? Drawer.Title : Dialog.Title
  const Descricao = movel ? Drawer.Description : Dialog.Description
  const Fechar = movel ? Drawer.Close : Dialog.Close
  const cabecalho = (
    <div className="panel-header">
      <div className="panel-heading">
        <Titulo key={titulo} ref={onTitulo} id="titulo-consulta" tabIndex={-1}>{titulo}</Titulo>
        <div className="panel-actions">
          {movel && aba === "local" && (
            <button type="button" className="icon-button" aria-expanded={expandido} aria-controls="conteudo-consulta"
              aria-label={expandido ? "Recolher detalhes" : "Expandir detalhes"} onClick={() => onExpandir(!expandido)}>
              {expandido ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronUp size={18} aria-hidden="true" />}
            </button>
          )}
          <Fechar className="icon-button" aria-label={movel ? "Ocultar painel" : aba === "local" ? "Fechar ficha" : "Fechar painel"}>
            <X size={20} aria-hidden="true" />
          </Fechar>
        </div>
      </div>
      {aba === 'local' ? (
        <Descricao className="feature-type">
          {feicao ? <IconeCamada nome={feicao.properties.categoria} /> : <MapPin size={18} aria-hidden="true" />}
          {feicao && feicao.properties.categoria !== selecionado?.tipo && feicao.properties.categoria + ' · '}
          {selecionado?.tipo}
        </Descricao>
      ) : <Descricao>{aba === 'revisao' ? 'Conferência e publicação das contribuições.' : aba === 'cadastro' ? 'Contribuição de campo · Bauru, SP' : 'Prancha, referências urbanas e contribuições de campo.'}</Descricao>}
    </div>
  )
  const mudarAbertura = (valor: boolean) => { if (!valor) onFechar() }
  const painel = aba === 'cadastro' || aba === 'revisao' ? children : aba === 'local' && selecionado
    ? <Ficha key={selecionado.id} selecionado={selecionado} feicao={feicao} />
    : aba === 'legenda' ? <Legenda contagens={contagens} /> : (
      <ControlesCamadas visiveis={visiveis} onAlternar={onAlternar}
        filtros={filtros} onFiltros={onFiltros} quantidade={quantidade}
        contagens={contagens} estadoPublicados={estadoPublicados} onAtualizarPublicados={onAtualizarPublicados} />
    )

  if (movel) {
    const compacto = aba === 'cadastro' ? Boolean(compactoCadastro) : aba === 'local' && !expandido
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
              <Drawer.Content id="conteudo-consulta" ref={conteudo} className="panel-body"
                tabIndex={aba === 'camadas' ? undefined : 0}>{painel}</Drawer.Content>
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
          <div id="conteudo-consulta" ref={conteudo} className="panel-body"
            tabIndex={aba === 'camadas' ? undefined : 0}>{painel}</div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
