// Caixa de ferramentas (coluna da esquerda): selecionar, mão, texto, formas, desenho livre, caneta e imagem.
import { IText, PencilBrush } from 'fabric'
import { escaparHtml } from '../utils/html.js'
import { icone } from '../componentes/icones.js'
import { FORMAS } from './formas.js'
import { FONTE_PADRAO } from './fontes.js'

/** id → { nome, icone, atalho, avancado? } (a ordem é a da coluna). */
export const FERRAMENTAS = {
  selecionar: { nome: 'Selecionar', icone: 'mouse-pointer-2', atalho: 'V' },
  mao: { nome: 'Mão (arrastar a vista)', icone: 'hand', atalho: 'H' },
  texto: { nome: 'Texto', icone: 'type', atalho: 'T' },
  formas: { nome: 'Formas', icone: 'shapes', atalho: 'F' },
  desenho: { nome: 'Desenho livre', icone: 'pencil', atalho: 'P' },
  caneta: { nome: 'Caneta (curvas e retas)', icone: 'pen-tool', atalho: 'B', avancado: true },
  imagem: { nome: 'Imagem (SVG, PNG, JPG, WEBP, PDF, PSD)', icone: 'image', atalho: 'I' },
}

/**
 * @param {object} p
 * @param {ReturnType<import('./tela.js').criarTela>} p.tela
 * @param {HTMLElement} p.caixa coluna de ferramentas
 * @param {HTMLElement} p.menuFormas
 * @param {HTMLElement} p.moldura área com rolagem (ferramenta mão)
 * @param {() => string} p.corAtual cor de preenchimento atual (desenho livre)
 * @param {(arquivo: File) => void} p.aoEscolherArquivo
 * @param {{ iniciar: () => void, parar: () => void }} [p.caneta]
 */
export function criarFerramentas({ tela, caixa, menuFormas, moldura, corAtual, aoEscolherArquivo, caneta }) {
  const canvas = tela.canvas
  let ativa = 'selecionar'

  caixa.innerHTML = Object.entries(FERRAMENTAS).map(([id, f]) => id === 'imagem'
    ? `<label class="ferramenta" title="${escaparHtml(f.nome)} (${f.atalho})">${icone(f.icone)}<span class="so-leitor">${escaparHtml(f.nome)}</span>
        <input type="file" id="arquivoImagem" accept=".svg,.png,.jpg,.jpeg,.webp,.pdf,.ai,.psd,.cdr,.eps"></label>`
    : `<button type="button" class="ferramenta${f.avancado ? ' so-avancado' : ''}" data-ferramenta="${id}" title="${escaparHtml(f.nome)} (${f.atalho})" aria-pressed="false">
        ${icone(f.icone)}<span class="so-leitor">${escaparHtml(f.nome)}</span></button>`).join('')

  menuFormas.innerHTML = Object.entries(FORMAS).map(([id, f]) =>
    `<button type="button" role="menuitem" data-forma="${id}">${icone(f.icone)}<span>${escaparHtml(f.nome)}</span></button>`).join('')

  function fecharMenuFormas() { menuFormas.classList.add('oculto') }
  function abrirMenuFormas() {
    const botao = caixa.querySelector('[data-ferramenta="formas"]')
    const r = botao.getBoundingClientRect()
    menuFormas.style.top = `${r.top}px`
    menuFormas.style.left = `${r.right + 6}px`
    menuFormas.classList.remove('oculto')
    menuFormas.querySelector('button')?.focus()
  }

  // ---------- Mão: arrasta a vista ----------
  let arrastando = null
  moldura.addEventListener('pointerdown', (e) => {
    if (ativa !== 'mao' && !(e.button === 1)) return
    arrastando = { x: e.clientX, y: e.clientY, l: moldura.scrollLeft, t: moldura.scrollTop }
    moldura.setPointerCapture(e.pointerId)
    moldura.classList.add('arrastando')
    e.preventDefault()
  }, true)
  moldura.addEventListener('pointermove', (e) => {
    if (!arrastando) return
    moldura.scrollLeft = arrastando.l - (e.clientX - arrastando.x)
    moldura.scrollTop = arrastando.t - (e.clientY - arrastando.y)
  })
  moldura.addEventListener('pointerup', () => { arrastando = null; moldura.classList.remove('arrastando') })

  // ---------- Texto: clique onde o texto começa ----------
  canvas.on('mouse:down', (e) => {
    if (ativa !== 'texto' || e.target?.isType?.('i-text', 'text', 'textbox')) return
    const p = canvas.getScenePoint(e.e)
    const texto = new IText('Seu texto', {
      left: p.x, top: p.y, originX: 'left', originY: 'center',
      fontFamily: FONTE_PADRAO, fontWeight: 'bold', fontSize: tela.tamanhoBase() * 0.1, fill: corAtual() || '#292a2d',
    })
    tela.inserir(texto, { centralizar: false })
    texto.enterEditing()
    texto.selectAll()
    escolher('selecionar')
  })

  function escolher(id) {
    if (id === 'formas') return menuFormas.classList.contains('oculto') ? abrirMenuFormas() : fecharMenuFormas()
    if (id === 'imagem') return caixa.querySelector('#arquivoImagem').click()
    if (ativa === 'caneta' && id !== 'caneta') caneta?.parar()
    ativa = id
    fecharMenuFormas()
    canvas.isDrawingMode = id === 'desenho'
    if (canvas.isDrawingMode) {
      const pincel = new PencilBrush(canvas)
      pincel.color = corAtual() || '#292a2d'
      pincel.width = Math.max(2, tela.tamanhoBase() * 0.012) * tela.escala()
      pincel.decimate = 2
      canvas.freeDrawingBrush = pincel
    }
    canvas.selection = id === 'selecionar'
    canvas.defaultCursor = { mao: 'grab', texto: 'text', caneta: 'crosshair' }[id] ?? 'default'
    canvas.getObjects().forEach((o) => { if (!o.papel && !o.bloqueado) o.set({ evented: id === 'selecionar' }) })
    moldura.classList.toggle('modo-mao', id === 'mao')
    caixa.querySelectorAll('[data-ferramenta]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ferramenta === id)))
    if (id === 'caneta') caneta?.iniciar()
    if (id !== 'selecionar') canvas.discardActiveObject()
    canvas.requestRenderAll()
  }

  caixa.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ferramenta]')
    if (b) escolher(b.dataset.ferramenta)
  })
  caixa.querySelector('#arquivoImagem').addEventListener('change', (e) => {
    const arquivo = e.target.files[0]
    e.target.value = ''
    if (arquivo) aoEscolherArquivo(arquivo)
  })
  menuFormas.addEventListener('click', (e) => {
    const b = e.target.closest('[data-forma]')
    if (!b) return
    fecharMenuFormas()
    escolher('selecionar')
    tela.adicionarForma(FORMAS[b.dataset.forma].criar)
  })
  document.addEventListener('pointerdown', (e) => {
    if (!menuFormas.contains(e.target) && !e.target.closest('[data-ferramenta="formas"]')) fecharMenuFormas()
  })
  menuFormas.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharMenuFormas() })

  /** Atalhos de uma letra (sem Ctrl), fora de campos de texto. */
  function atalho(tecla) {
    const id = Object.entries(FERRAMENTAS).find(([, f]) => f.atalho === tecla.toUpperCase())?.[0]
    if (!id || (FERRAMENTAS[id].avancado && !document.documentElement.classList.contains('modo-avancado'))) return false
    escolher(id)
    return true
  }

  escolher('selecionar')
  return { escolher, atalho, ativa: () => ativa }
}
