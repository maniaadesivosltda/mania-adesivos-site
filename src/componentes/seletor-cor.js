// Seletor de cor sempre aberto (área de saturação/brilho, faixa de matiz, conta-gotas e RGB/HEX).
// O <input type="color"> do navegador só abre numa janela; aqui ele fica visível no painel.
import { hexParaRgb, rgbParaHex, rgbParaHsv, hsvParaRgb } from '../utils/cor.js'
import { icone } from './icones.js'

/**
 * @param {HTMLElement} elemento onde o seletor é desenhado
 * @param {{ cor?: string, aoMudar: (hex: string) => void, rotulo?: string }} opcoes
 */
export function criarSeletorCor(elemento, { cor = '#ffffff', aoMudar, rotulo = 'Cor' }) {
  let hsv = rgbParaHsv(hexParaRgb(cor) ?? { r: 255, g: 255, b: 255 })
  const temContaGotas = 'EyeDropper' in window

  elemento.classList.add('seletor-cor')
  elemento.innerHTML = `
    <div class="sc-area" tabindex="0" role="slider" aria-label="${rotulo}: saturação e brilho (use as setas)"><span class="sc-cursor"></span></div>
    <div class="sc-linha">
      ${temContaGotas ? `<button type="button" class="sc-conta-gotas" aria-label="Pegar cor da tela" title="Conta-gotas">${icone('pipette', 'icone icone-p')}</button>` : ''}
      <span class="sc-amostra" aria-hidden="true"></span>
      <input class="sc-matiz" type="range" min="0" max="359" aria-label="${rotulo}: matiz">
    </div>
    <div class="sc-valores">
      ${['r', 'g', 'b'].map((c) => `<label><input data-canal="${c}" inputmode="numeric" maxlength="3" aria-label="${c.toUpperCase()}"><span>${c.toUpperCase()}</span></label>`).join('')}
      <label class="sc-hex"><input data-hex maxlength="7" spellcheck="false" aria-label="Código da cor"><span>HEX</span></label>
    </div>`

  const area = elemento.querySelector('.sc-area')
  const cursor = elemento.querySelector('.sc-cursor')
  const matiz = elemento.querySelector('.sc-matiz')
  const amostra = elemento.querySelector('.sc-amostra')
  const canais = Object.fromEntries([...elemento.querySelectorAll('[data-canal]')].map((i) => [i.dataset.canal, i]))
  const hex = elemento.querySelector('[data-hex]')

  function desenhar(exceto) {
    const rgb = hsvParaRgb(hsv)
    const atual = rgbParaHex(rgb)
    area.style.setProperty('--matiz', `hsl(${hsv.h} 100% 50%)`)
    cursor.style.left = `${hsv.s * 100}%`
    cursor.style.top = `${(1 - hsv.v) * 100}%`
    cursor.style.background = atual
    amostra.style.background = atual
    if (exceto !== matiz) matiz.value = Math.round(hsv.h)
    for (const c of ['r', 'g', 'b']) if (canais[c] !== exceto) canais[c].value = rgb[c]
    if (exceto !== hex) hex.value = atual
    area.setAttribute('aria-valuetext', atual)
    return atual
  }

  const mudar = (exceto) => aoMudar(desenhar(exceto))

  // Arrastar na área: saturação (x) e brilho (y).
  function pelaPosicao(e) {
    const r = area.getBoundingClientRect()
    hsv = { ...hsv, s: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), v: 1 - Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }
    mudar()
  }
  area.addEventListener('pointerdown', (e) => {
    area.setPointerCapture(e.pointerId)
    pelaPosicao(e)
    const mover = (ev) => pelaPosicao(ev)
    area.addEventListener('pointermove', mover)
    area.addEventListener('pointerup', () => area.removeEventListener('pointermove', mover), { once: true })
  })
  area.addEventListener('keydown', (e) => {
    const passo = e.shiftKey ? 0.1 : 0.02
    const deltas = { ArrowLeft: [-passo, 0], ArrowRight: [passo, 0], ArrowUp: [0, passo], ArrowDown: [0, -passo] }
    const d = deltas[e.key]
    if (!d) return
    e.preventDefault()
    hsv = { ...hsv, s: Math.min(1, Math.max(0, hsv.s + d[0])), v: Math.min(1, Math.max(0, hsv.v + d[1])) }
    mudar()
  })

  matiz.addEventListener('input', () => { hsv = { ...hsv, h: Number(matiz.value) }; mudar(matiz) })
  for (const entrada of Object.values(canais)) {
    entrada.addEventListener('input', () => {
      const rgb = Object.fromEntries(Object.entries(canais).map(([c, i]) => [c, Math.min(255, Math.max(0, Number(i.value) || 0))]))
      hsv = rgbParaHsv(rgb)
      mudar(entrada)
    })
  }
  hex.addEventListener('input', () => {
    const rgb = hexParaRgb(hex.value)
    if (!rgb) return
    hsv = rgbParaHsv(rgb)
    mudar(hex)
  })
  elemento.querySelector('.sc-conta-gotas')?.addEventListener('click', async () => {
    try {
      const { sRGBHex } = await new window.EyeDropper().open()
      hsv = rgbParaHsv(hexParaRgb(sRGBHex))
      mudar()
    } catch { /* a pessoa cancelou */ }
  })

  desenhar()
  return {
    /** Mostra outra cor sem avisar (ex.: ao desfazer). */
    definir(nova) {
      const rgb = hexParaRgb(nova)
      if (!rgb) return
      hsv = rgbParaHsv(rgb)
      desenhar()
    },
  }
}
