// Painel "Efeitos" (modo avançado): opacidade e sombra do selecionado.
import { Shadow } from 'fabric'

export function criarPainelEfeitos({ tela, elemento }) {
  let temporizador
  elemento.innerHTML = `
    <p class="texto-suave texto-pequeno" data-sem-selecao>Selecione um elemento.</p>
    <div class="opcoes-cor" data-com-selecao>
      <label class="campo-linha">Opacidade<input type="range" min="5" max="100" data-efeito="opacidade"><output data-saida="opacidade"></output></label>
      <label class="caixa"><input type="checkbox" data-efeito="sombra"><span>Sombra</span></label>
      <div class="opcoes-cor" data-opcoes-sombra>
        <label class="campo-linha">Cor<input type="color" data-efeito="sombra-cor" value="#000000"></label>
        <label class="campo-linha">Desfoque<input type="range" min="0" max="40" data-efeito="sombra-desfoque"><output data-saida="sombra-desfoque"></output></label>
        <label class="campo-linha">Distância<input type="range" min="0" max="40" data-efeito="sombra-distancia"><output data-saida="sombra-distancia"></output></label>
        <label class="campo-linha">Transparência<input type="range" min="10" max="100" data-efeito="sombra-forca"><output data-saida="sombra-forca"></output></label>
      </div>
    </div>`
  const $ = (sel) => elemento.querySelector(sel)
  const campo = (nome) => $(`[data-efeito="${nome}"]`)

  function registrarDepois() {
    clearTimeout(temporizador)
    temporizador = setTimeout(() => tela.registrar(), 350)
  }

  /** Sombra a partir dos controles; o tamanho acompanha a arte (desfoque e distância em % do lado menor / 4). */
  function sombraDosControles() {
    const base = tela.tamanhoBase() / 400
    const forca = Number(campo('sombra-forca').value) / 100
    const hex = campo('sombra-cor').value
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    const d = Number(campo('sombra-distancia').value) * base
    return new Shadow({ color: `rgba(${rgb.join(',')},${forca})`, blur: Number(campo('sombra-desfoque').value) * base, offsetX: d, offsetY: d })
  }

  elemento.addEventListener('input', (e) => {
    const nome = e.target.dataset.efeito
    if (!nome || !tela.selecionado()) return
    if (nome === 'opacidade') tela.alterar({ opacity: Number(e.target.value) / 100 }, false)
    if (nome === 'sombra') tela.alterar({ shadow: e.target.checked ? sombraDosControles() : null }, false)
    if (nome.startsWith('sombra-')) {
      campo('sombra').checked = true
      tela.alterar({ shadow: sombraDosControles() }, false)
    }
    atualizarSaidas()
    registrarDepois()
  })

  function atualizarSaidas() {
    for (const saida of elemento.querySelectorAll('[data-saida]')) {
      const v = campo(saida.dataset.saida).value
      saida.textContent = saida.dataset.saida === 'opacidade' || saida.dataset.saida === 'sombra-forca' ? `${v}%` : v
    }
    $('[data-opcoes-sombra]').classList.toggle('oculto', !campo('sombra').checked)
  }

  function sincronizar() {
    const o = tela.selecionado()
    $('[data-sem-selecao]').classList.toggle('oculto', Boolean(o))
    $('[data-com-selecao]').classList.toggle('oculto', !o)
    if (!o) return
    if (document.activeElement?.closest('[data-com-selecao]')) return // não muda o que a pessoa está arrastando
    campo('opacidade').value = Math.round((o.opacity ?? 1) * 100)
    const s = o.shadow
    campo('sombra').checked = Boolean(s)
    if (s) {
      const base = tela.tamanhoBase() / 400
      const m = String(s.color).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/)
      if (m) {
        campo('sombra-cor').value = `#${[m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`
        campo('sombra-forca').value = Math.round(Number(m[4] ?? 1) * 100)
      }
      campo('sombra-desfoque').value = Math.round(s.blur / base)
      campo('sombra-distancia').value = Math.round(s.offsetX / base)
    } else {
      campo('sombra-desfoque').value = 12
      campo('sombra-distancia').value = 8
      campo('sombra-forca').value = 45
    }
    atualizarSaidas()
  }

  return { sincronizar }
}
