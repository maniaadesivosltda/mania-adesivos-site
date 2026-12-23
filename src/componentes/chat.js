// Conversa de um pedido/orçamento (cliente ↔ equipe). Usado em Minha conta e no painel.
// Enter envia; Shift+Enter quebra a linha. Mensagens novas chegam na hora (Realtime ou outra aba na demonstração).
import { escaparHtml } from '../utils/html.js'
import { icone } from './icones.js'
import '../estilos/chat.css'
import { listarMensagens, enviarMensagem, marcarLidas, ouvirMensagens, validarMensagem, LIMITE_MENSAGEM } from '../servicos/mensagens.js'

const hora = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

/**
 * @param {HTMLElement} elemento onde a conversa é desenhada
 * @param {{ conversa: {tipo: 'pedido'|'orcamento', id: string}, souEquipe: boolean, aoLer?: () => void }} opcoes
 * @returns {() => void} parar (sair da conversa)
 */
export function abrirChat(elemento, { conversa, souEquipe, aoLer }) {
  let parar = () => {}
  const ids = new Set()
  elemento.innerHTML = `
    <div class="chat">
      <ol class="chat-mensagens" aria-live="polite" aria-label="Mensagens"><li class="chat-vazio">Carregando…</li></ol>
      <form class="chat-envio" novalidate>
        <label class="so-leitor" for="chatTexto-${conversa.id}">Sua mensagem</label>
        <textarea id="chatTexto-${conversa.id}" rows="1" maxlength="${LIMITE_MENSAGEM}" placeholder="${souEquipe ? 'Responder ao cliente…' : 'Escreva sua dúvida ou detalhe do pedido…'}"></textarea>
        <button type="submit" class="btn chat-enviar" aria-label="Enviar">${icone('send', 'icone icone-p')}</button>
      </form>
      <p class="chat-erro erro-campo" role="alert"></p>
    </div>`
  const lista = elemento.querySelector('.chat-mensagens')
  const form = elemento.querySelector('.chat-envio')
  const campo = form.querySelector('textarea')
  const erro = elemento.querySelector('.chat-erro')

  const minha = (m) => m.da_equipe === souEquipe
  // Cliente: "Você" e "Neia · Mania Adesivos". Equipe: o nome de quem escreveu (várias pessoas usam a mesma conversa).
  const autor = (m) => {
    const nome = m.autor_nome || (m.da_equipe ? 'Equipe Mania' : 'Cliente')
    if (souEquipe) return m.da_equipe ? nome : `${nome} (cliente)`
    return minha(m) ? 'Você' : `${nome} · Mania Adesivos`
  }
  function adicionar(m) {
    if (ids.has(m.id)) return
    ids.add(m.id)
    lista.querySelector('.chat-vazio')?.remove()
    lista.insertAdjacentHTML('beforeend', `
      <li class="chat-balao ${minha(m) ? 'minha' : 'outra'}${m.da_equipe ? ' da-equipe' : ''}">
        <span class="chat-autor">${escaparHtml(autor(m))}</span>
        <p>${escaparHtml(m.texto).replace(/\n/g, '<br>')}</p>
        <time datetime="${escaparHtml(m.criado_em)}">${hora(m.criado_em)}${minha(m) && m.lida_em ? ` · ${icone('check-check', 'icone icone-p')}lida` : ''}</time>
      </li>`)
    lista.scrollTop = lista.scrollHeight
  }
  const ler = () => marcarLidas(conversa).then(() => aoLer?.()).catch(() => {})

  listarMensagens(conversa).then((mensagens) => {
    lista.innerHTML = mensagens.length ? '' : `<li class="chat-vazio">${icone('message-circle')}<span>${souEquipe
      ? 'Nenhuma mensagem ainda. Escreva para o cliente: ele vê na conta dele.'
      : 'Alguma dúvida ou detalhe sobre este pedido? Escreva aqui: a equipe da Mania responde por aqui mesmo.'}</span></li>`
    mensagens.forEach(adicionar)
    ler()
    parar = ouvirMensagens(conversa, (m) => { adicionar(m); if (!minha(m)) ler() })
  }).catch((e) => { lista.innerHTML = `<li class="chat-vazio">${escaparHtml(e.message)}</li>` })

  const ajustarAltura = () => { campo.style.height = 'auto'; campo.style.height = `${Math.min(campo.scrollHeight, 140)}px` }
  campo.addEventListener('input', () => { ajustarAltura(); erro.textContent = '' })
  campo.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit() } })
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const { erro: problema } = validarMensagem(campo.value)
    if (problema) { erro.textContent = problema; return }
    const botao = form.querySelector('button')
    botao.disabled = true
    try {
      adicionar(await enviarMensagem(conversa, campo.value))
      campo.value = ''
      ajustarAltura()
    } catch (falha) {
      erro.textContent = falha.message
    } finally {
      botao.disabled = false
      campo.focus()
    }
  })
  return () => parar()
}
