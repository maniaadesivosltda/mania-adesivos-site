// Tela cheia: botão no topo (liga/desliga) e aviso na primeira entrada recomendando usar em tela cheia.
// "Agora não" vale até o navegador ser fechado (sessionStorage).
const CHAVE_AVISO = 'mania-editor-aviso-tela-cheia'

const suportado = () => Boolean(document.documentElement.requestFullscreen) && document.fullscreenEnabled !== false
const ativa = () => Boolean(document.fullscreenElement)

export function configurarTelaCheia({ botao, dialogo }) {
  if (!suportado()) { botao.hidden = true; return } // ex.: iPhone (Safari não deixa a página ficar em tela cheia)

  const alternar = () => (ativa() ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})
  function desenhar() {
    const rotulo = ativa() ? 'Sair da tela cheia' : 'Tela cheia'
    botao.querySelector('use').setAttribute('href', ativa() ? '#i-minimize' : '#i-maximize')
    botao.setAttribute('aria-label', rotulo)
    botao.title = `${rotulo} (F11)`
    botao.setAttribute('aria-pressed', String(ativa()))
  }
  botao.addEventListener('click', alternar)
  document.addEventListener('fullscreenchange', desenhar)
  desenhar()

  let visto = false
  try { visto = sessionStorage.getItem(CHAVE_AVISO) === '1' } catch { /* sem armazenamento */ }
  if (visto || ativa()) return
  const fechar = () => {
    try { sessionStorage.setItem(CHAVE_AVISO, '1') } catch { /* sem armazenamento */ }
    dialogo.close()
  }
  dialogo.querySelector('[data-tela-cheia]').addEventListener('click', () => { fechar(); alternar() })
  dialogo.querySelector('[data-agora-nao]').addEventListener('click', fechar)
  dialogo.addEventListener('cancel', fechar)
  dialogo.showModal()
}
