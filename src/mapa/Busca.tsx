import { Combobox } from '@base-ui/react/combobox'
import { useMemo, useRef, useState } from 'react'
import { Building2, Check, ChevronDown, MapPin, Route, Search, X } from 'lucide-react'
import { buscarLugares, carregarIndiceUrbano, lugaresDaPrancha, prepararBusca } from './dados'
import type { Lugar } from './dados'

export default function Busca({ onSelecionar, desativada = false, lugaresAdicionais = [] }: {
  onSelecionar: (lugar: Lugar, origem: HTMLInputElement | null) => void
  desativada?: boolean
  lugaresAdicionais?: Lugar[]
}) {
  const [consulta, setConsulta] = useState('')
  const [selecionado, setSelecionado] = useState<Lugar | null>(null)
  const [estado, setEstado] = useState<'inicial' | 'carregando' | 'pronto' | 'falhou'>('inicial')
  const [urbano, setUrbano] = useState<Lugar[]>([])
  const campo = useRef<HTMLInputElement>(null)
  const indice = useMemo(() => prepararBusca([...lugaresDaPrancha, ...urbano, ...lugaresAdicionais]), [urbano, lugaresAdicionais])
  const resultados = useMemo(() => consulta.trim() ? buscarLugares(indice, consulta) : lugaresDaPrancha.slice(0, 6), [indice, consulta])

  function prepararIndice() {
    if (estado !== 'inicial' && estado !== 'falhou') return
    setEstado('carregando')
    carregarIndiceUrbano().then((itens) => {
      setUrbano(itens)
      setEstado('pronto')
    }).catch(() => setEstado('falhou'))
  }

  return (
    <div className="search-form" role="search" aria-label="Buscar em Bauru">
      <label className="sr-only" htmlFor="busca-lugar">Buscar no mapa</label>
      <Combobox.Root disabled={desativada} items={resultados} filter={null} value={selecionado} inputValue={consulta}
        itemToStringLabel={(lugar) => lugar.nome} isItemEqualToValue={(a, b) => a.id === b.id}
        onInputValueChange={(texto) => setConsulta(texto)}
        onOpenChange={(aberto) => { if (aberto) prepararIndice() }}
        onValueChange={(lugar) => {
          setSelecionado(lugar)
          if (lugar) onSelecionar(lugar, campo.current)
        }}>
        <div className="combobox-input">
          <Search size={17} aria-hidden="true" />
          <Combobox.Input ref={campo} id="busca-lugar" placeholder="Buscar rua, bairro ou local" />
          <Combobox.Clear className="icon-button combo-clear" aria-label="Limpar busca"><X size={15} aria-hidden="true" /></Combobox.Clear>
          <Combobox.Trigger className="icon-button combo-trigger" aria-label="Mostrar sugestões"><ChevronDown size={17} aria-hidden="true" /></Combobox.Trigger>
        </div>
        <Combobox.Portal>
          <Combobox.Positioner sideOffset={5} className="combobox-positioner">
            <Combobox.Popup className="combobox-popup" finalFocus={false}>
              {resultados.length > 0 && <div className="combo-label">{consulta.trim() ? "Resultados" : "Locais de referência"}</div>}
              <Combobox.Empty className="combo-empty">{estado === "carregando" ? "Carregando locais de Bauru…" : "Nenhum local encontrado no índice."}</Combobox.Empty>
              <Combobox.List className="combo-list" aria-label="Resultados da busca">
                {(lugar: Lugar) => {
                  const Icone = ['Via', 'Rua', 'Avenida'].includes(lugar.tipo) ? Route : lugar.tipo === 'Bairro' ? MapPin : Building2
                  return (
                    <Combobox.Item className="combo-item" key={lugar.id} value={lugar}>
                      <Icone size={16} aria-hidden="true" />
                      <span><strong>{lugar.nome}</strong><small>{lugar.tipo}</small></span>
                      <Combobox.ItemIndicator className="combo-check"><Check size={16} aria-hidden="true" /></Combobox.ItemIndicator>
                    </Combobox.Item>
                  )
                }}
              </Combobox.List>
              {estado === "falhou" && <p className="combo-message" role="status">Índice urbano indisponível. A amostra da prancha continua na busca.</p>}
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    </div>
  )
}
