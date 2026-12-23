// Painel "Camadas": lista do mais à frente para o mais atrás; clicar seleciona (Shift/Ctrl soma),
// olho mostra/esconde, cadeado trava, arrastar muda a ordem e duplo clique renomeia.
import { escaparHtml } from '../utils/html.js'
import { icone } from '../componentes/icones.js'

const ICONES = { 'i-text': 'type', text: 'type', textbox: 'type', rect: 'square', circle: 'circle', ellipse: 'circle', triangle: 'triangle', polygon: 'hexagon', polyline: 'spline', line: 'minus', path: 'spline', image: 'image', group: 'group' }

export function criarCamadas({ tela, lista, vazio }) {
  let arrastado = null

  function desenhar() {
    const itens = tela.elementos()
    vazio.classList.toggle('oculto', itens.length > 0)
    if (lista.querySelector('.renomeando')) return // não atrapalha quem está digitando o nome
    lista.innerHTML = itens.map((e) => `
      <li class="camada${e.ativo ? ' ativa' : ''}${e.visivel ? '' : ' escondida'}${e.bloqueado ? ' travada' : ''}" draggable="true" data-camada="${e.indice}">
        <span class="alca" aria-hidden="true">${icone('grip-vertical', 'icone icone-p')}</span>
        <button type="button" class="nome-camada" data-selecionar="${e.indice}" aria-pressed="${e.ativo}">
          ${icone(ICONES[e.tipo] ?? 'square', 'icone icone-p')}<span>${escaparHtml(e.nome)}</span></button>
        <button type="button" class="acao-camada" data-visivel="${e.indice}" aria-label="${e.visivel ? 'Esconder' : 'Mostrar'} ${escaparHtml(e.nome)}" title="${e.visivel ? 'Esconder' : 'Mostrar'}">${icone(e.visivel ? 'eye' : 'eye-off', 'icone icone-p')}</button>
        <button type="button" class="acao-camada" data-travar="${e.indice}" aria-label="${e.bloqueado ? 'Destravar' : 'Travar'} ${escaparHtml(e.nome)}" title="${e.bloqueado ? 'Destravar' : 'Travar'}">${icone(e.bloqueado ? 'lock' : 'lock-open', 'icone icone-p')}</button>
      </li>`).join('')
  }

  lista.addEventListener('click', (e) => {
    const sel = e.target.closest('[data-selecionar]')
    const vis = e.target.closest('[data-visivel]')
    const trava = e.target.closest('[data-travar]')
    if (sel) tela.selecionarElemento(Number(sel.dataset.selecionar), e.shiftKey || e.ctrlKey || e.metaKey)
    if (vis) tela.alternarVisivel(Number(vis.dataset.visivel))
    if (trava) tela.alternarBloqueio(Number(trava.dataset.travar))
  })

  // Duplo clique: renomear no lugar.
  lista.addEventListener('dblclick', (e) => {
    const botao = e.target.closest('[data-selecionar]')
    if (!botao) return
    const indice = Number(botao.dataset.selecionar)
    const span = botao.querySelector('span')
    const campo = Object.assign(document.createElement('input'), { value: span.textContent, maxLength: 40, className: 'renomeando', 'aria-label': 'Nome da camada' })
    span.replaceWith(campo)
    campo.focus()
    campo.select()
    let feito = false
    const concluir = (salvar) => {
      if (feito) return
      feito = true
      campo.remove()
      if (salvar && campo.value.trim()) tela.renomear(indice, campo.value)
      desenhar()
    }
    campo.addEventListener('keydown', (ev) => {
      ev.stopPropagation()
      if (ev.key === 'Enter') concluir(true)
      if (ev.key === 'Escape') concluir(false)
    })
    campo.addEventListener('blur', () => concluir(true))
  })

  // Arrastar para reordenar (a lista mostra de cima = frente; o índice conta de baixo para cima).
  lista.addEventListener('dragstart', (e) => {
    const li = e.target.closest('[data-camada]')
    if (!li) return
    arrastado = Number(li.dataset.camada)
    e.dataTransfer.effectAllowed = 'move'
    li.classList.add('arrastada')
  })
  lista.addEventListener('dragover', (e) => {
    if (arrastado == null) return
    e.preventDefault()
    lista.querySelectorAll('.alvo-acima, .alvo-abaixo').forEach((li) => li.classList.remove('alvo-acima', 'alvo-abaixo'))
    const li = e.target.closest('[data-camada]')
    if (!li) return
    const r = li.getBoundingClientRect()
    li.classList.add(e.clientY < r.top + r.height / 2 ? 'alvo-acima' : 'alvo-abaixo')
  })
  lista.addEventListener('drop', (e) => {
    e.preventDefault()
    const li = e.target.closest('[data-camada]')
    if (li && arrastado != null) {
      const alvo = Number(li.dataset.camada)
      const acima = li.classList.contains('alvo-acima')
      // "acima" na lista = mais à frente = índice maior
      let destino = acima ? alvo + 1 : alvo
      if (arrastado < destino) destino -= 1
      tela.moverCamada(arrastado, destino)
    }
    arrastado = null
  })
  lista.addEventListener('dragend', () => { arrastado = null; desenhar() })

  return { desenhar }
}
