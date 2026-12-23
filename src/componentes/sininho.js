// Sininho de notificações do cliente (topo de Minha conta). Abre a lista; abrir a lista dá tudo por lido.
import { escaparHtml } from '../utils/html.js'
import { icone } from './icones.js'
import { minhasNotificacoes, marcarNotificacoesLidas, ouvirNotificacoes, quandoFoi } from '../servicos/notificacoes.js'
import '../estilos/sininho.css'

const ICONES = { status: 'package', mensagem: 'message-circle', promocao: 'megaphone', aviso: 'bell' }

/**
 * @param {HTMLElement} lugar elemento onde o botão é colocado
 * @param {{ perfilId: string, abrirLink: (link: string) => void }} opcoes
 */
export function criarSininho(lugar, { perfilId, abrirLink }) {
  lugar.innerHTML = `
    <div class="sininho">
      <button type="button" class="sininho-botao" aria-expanded="false" aria-controls="painelNotificacoes">
        ${icone('bell')}<span class="sininho-contador" hidden></span>
      </button>
      <section class="sininho-painel" id="painelNotificacoes" hidden aria-label="Notificações">
        <header><b>Notificações</b><a href="#configuracoes" class="sininho-config">${icone('settings', 'icone icone-p')}Preferências</a></header>
        <ol class="sininho-lista"></ol>
      </section>
    </div>`
  const botao = lugar.querySelector('.sininho-botao')
  const painel = lugar.querySelector('.sininho-painel')
  const contador = lugar.querySelector('.sininho-contador')
  const lista = lugar.querySelector('.sininho-lista')
  let notificacoes = []

  function desenhar() {
    const novas = notificacoes.filter((n) => !n.lida_em).length
    contador.hidden = !novas
    contador.textContent = novas > 9 ? '9+' : String(novas)
    botao.setAttribute('aria-label', novas ? `Notificações: ${novas} nova${novas > 1 ? 's' : ''}` : 'Notificações')
    botao.classList.toggle('tem-novas', novas > 0)
    lista.innerHTML = notificacoes.length ? notificacoes.map((n) => `
      <li><button type="button" class="sininho-item${n.lida_em ? '' : ' nova'}" data-link="${escaparHtml(n.link)}">
        <span class="sininho-icone tipo-${escaparHtml(n.tipo)}">${icone(ICONES[n.tipo] ?? 'bell', 'icone icone-p')}</span>
        <span class="sininho-texto"><b>${escaparHtml(n.titulo)}</b>${n.texto ? `<span>${escaparHtml(n.texto)}</span>` : ''}
          <time datetime="${escaparHtml(n.criado_em)}">${quandoFoi(n.criado_em)}</time></span>
      </button></li>`).join('')
      : `<li class="sininho-vazio">${icone('bell')}<span>Nada por aqui. Avisamos quando o seu pedido andar ou a equipe responder.</span></li>`
  }

  const carregar = () => minhasNotificacoes().then((l) => { notificacoes = l; desenhar() }).catch(() => {})

  function abrir(sim) {
    painel.hidden = !sim
    botao.setAttribute('aria-expanded', String(sim))
    if (sim) {
      const ids = notificacoes.filter((n) => !n.lida_em).map((n) => n.id)
      // Ficam destacadas enquanto o painel está aberto; o contador some na hora.
      marcarNotificacoesLidas(ids).catch(() => {})
      contador.hidden = true
      botao.classList.remove('tem-novas')
    } else {
      notificacoes.forEach((n) => { n.lida_em ??= new Date().toISOString() })
      desenhar()
    }
  }

  botao.addEventListener('click', () => abrir(painel.hidden))
  lista.addEventListener('click', (e) => {
    const item = e.target.closest('[data-link]')
    if (!item) return
    abrir(false)
    abrirLink(item.dataset.link)
  })
  painel.querySelector('.sininho-config').addEventListener('click', () => abrir(false))
  document.addEventListener('click', (e) => { if (!painel.hidden && !lugar.contains(e.target)) abrir(false) })
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !painel.hidden) { abrir(false); botao.focus() } })

  carregar()
  const parar = ouvirNotificacoes(perfilId, carregar)
  return { atualizar: carregar, parar }
}
