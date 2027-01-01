import { Dialog } from '@base-ui/react/dialog'
import { BookOpen, ChevronRight, MapPinPlus, ShieldCheck, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { driver } from 'driver.js'
import type { Driver } from 'driver.js'
import { nomes, passosDoGuia } from './guias'
import type { ContextoGuia, Percurso, VistaGuia } from './tipos'
import 'driver.js/dist/driver.css'
import './ajuda.css'

const descricoes = {
  consulta: 'Busca, camadas, filtros, legenda e fichas dos locais.',
  cadastro: 'Localização, dados de campo, foto e envio para revisão.',
  revisao: 'Acesso da equipe, conferência e publicação dos pontos.',
}
const icones = { consulta: BookOpen, cadastro: MapPinPlus, revisao: ShieldCheck }
const percursos: Percurso[] = ['consulta', 'cadastro', 'revisao']

// Espera a renderização e as transições do painel, sem depender da velocidade da rede.
async function esperar(teste: () => boolean, cancelado: () => boolean, limite = 4000) {
  const inicio = performance.now()
  let prontoDesde = 0
  while (!cancelado() && performance.now() - inicio < limite) {
    if (teste()) {
      if (!prontoDesde) prontoDesde = performance.now()
      if (performance.now() - prontoDesde > 220) return true
    } else prontoDesde = 0
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  }
  return false
}

export default function Ajuda({ aberta, onAberta, contexto, onPreparar }: {
  aberta: boolean
  onAberta: (aberta: boolean) => void
  contexto: ContextoGuia
  onPreparar: (vista: VistaGuia) => void
}) {
  const guia = useRef<Driver | null>(null)
  const versao = useRef(0)
  const navegando = useRef(false)
  const [iniciando, setIniciando] = useState(false)
  const [erro, setErro] = useState('')
  const atuais = useRef({ contexto, onPreparar, onAberta })
  useEffect(() => { atuais.current = { contexto, onPreparar, onAberta } }, [contexto, onPreparar, onAberta])
  useEffect(() => () => { versao.current += 1; guia.current?.destroy() }, [])
  useEffect(() => {
    // Os painéis Base UI também escutam Escape no documento. A tecla fecha só o guia.
    const fecharPeloTeclado = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape' || !guia.current?.isActive()) return
      evento.preventDefault()
      evento.stopImmediatePropagation()
      guia.current.destroy()
    }
    window.addEventListener('keydown', fecharPeloTeclado, true)
    return () => window.removeEventListener('keydown', fecharPeloTeclado, true)
  }, [])

  async function iniciar(percurso: Percurso) {
    if (navegando.current) return
    navegando.current = true
    const pedido = ++versao.current
    const cancelado = () => pedido !== versao.current
    setErro('')
    setIniciando(true)
    const { contexto: atual, onPreparar: preparar, onAberta: mudarAbertura } = atuais.current
    if (percurso === 'revisao') {
      preparar('revisao')
      await esperar(() => Boolean(document.querySelector('.review-queue, .review-detail, .review-login, .review-access')), cancelado)
    }
    if (cancelado()) return
    const passos = passosDoGuia(percurso, atual)
    mudarAbertura(false)
    // A saída do modal precisa devolver o foco antes de o Driver.js assumir o teclado.
    await esperar(() => !document.querySelector('.help-dialog'), cancelado)
    if (cancelado()) return
    setIniciando(false)
    const mostrar = async (indice: number, primeira = false) => {
      if (cancelado()) return
      navegando.current = true
      const passo = passos[indice]
      if (passo.vista) atuais.current.onPreparar(passo.vista)
      const disponivel = await esperar(() => {
        if (!passo.alvo) return true
        const elemento = document.querySelector(passo.alvo)
        return !!elemento && elemento.getBoundingClientRect().height > 0
      }, cancelado)
      if (cancelado()) return
      if (!disponivel) {
        instancia.destroy()
        setErro('Esta parte da tela não ficou disponível. Seus dados foram mantidos. Tente abrir o guia novamente.')
        atuais.current.onAberta(true)
        navegando.current = false
        return
      }
      if (primeira) instancia.drive(indice)
      else instancia.moveTo(indice)
      navegando.current = false
    }
    const instancia = driver({
      animate: false, smoothScroll: false, allowClose: true,
      overlayClickBehavior: 'none', overlayColor: '#22211f', overlayOpacity: 0.5,
      stagePadding: 5, stageRadius: 8, popoverClass: 'arqhab-guide',
      disableActiveInteraction: true, allowPageInteraction: false, focus: 'popover',
      waitForRemovedElement: 5000,
      showProgress: true, progressText: '{{current}} de {{total}}',
      nextBtnText: 'Próximo', prevBtnText: 'Voltar', doneBtnText: 'Concluir guia', closeBtnLabel: 'Fechar guia',
      onNextClick: () => { if (!navegando.current) void mostrar((instancia.getActiveIndex() ?? 0) + 1) },
      onPrevClick: () => { if (!navegando.current) void mostrar((instancia.getActiveIndex() ?? 1) - 1) },
      onDoneClick: () => instancia.destroy(),
      onDestroyed: () => {
        versao.current += 1
        guia.current = null
        navegando.current = false
        requestAnimationFrame(() => document.getElementById('abrir-ajuda')?.focus({ preventScroll: true }))
      },
      steps: passos.map((passo) => ({
        element: passo.alvo,
        popover: { title: passo.titulo, description: passo.texto, side: 'right', align: 'start' },
      })),
    })
    guia.current = instancia
    await mostrar(0, true)
  }

  const bloquearOutros = contexto.cadastro !== null || contexto.confirmandoSaida
  return (
    <Dialog.Root open={aberta} onOpenChange={(valor) => { if (!iniciando) onAberta(valor) }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="help-backdrop" />
        <Dialog.Popup className="help-dialog"
          finalFocus={() => document.getElementById('abrir-ajuda')}>
          <div className="help-heading">
            <div><Dialog.Title>Como usar o mapa</Dialog.Title>
              <Dialog.Description>Escolha um passo a passo para acompanhar na tela.</Dialog.Description></div>
            <Dialog.Close className="icon-button" aria-label="Fechar ajuda" disabled={iniciando}><X size={20} aria-hidden="true" /></Dialog.Close>
          </div>
          <div className="help-content">
            <p className="help-note">Durante o guia, use Próximo e Voltar para conhecer os controles. Feche quando quiser para usar a plataforma.</p>
            <div className="help-paths">
              {percursos.map((percurso) => {
                const Icone = icones[percurso]
                return <button key={percurso} type="button" className="help-path"
                  disabled={iniciando || contexto.confirmandoSaida || (bloquearOutros && percurso !== 'cadastro')}
                  onClick={() => { void iniciar(percurso) }}>
                  <Icone size={21} aria-hidden="true" />
                  <span><strong>{nomes[percurso]}</strong><span>{descricoes[percurso]}</span></span>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              })}
            </div>
            {bloquearOutros && <p className="help-note">Seu cadastro está aberto. Você pode ver o guia desta etapa sem perder o que preencheu. Para os outros percursos, conclua ou feche o cadastro.</p>}
            {iniciando && <p role="status" className="help-note">Preparando o passo a passo…</p>}
            {erro && <p role="alert" className="help-error">{erro}</p>}
            <p className="help-note help-privacy">Os guias não enviam formulários, não alteram permissões e não aprovam registros.</p>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
