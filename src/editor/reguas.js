// Réguas em centímetros (zero na linha de corte) e posição do cursor na barra de status.
import { SANGRIA_MM } from './medidas.js'

const PASSOS_MM = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000]

/** Escolhe o passo (mm) para os números ficarem a pelo menos ~56 px um do outro. */
export function passoDaRegua(pxPorMm, minimoPx = 56) {
  return PASSOS_MM.find((p) => p * pxPorMm >= minimoPx) ?? PASSOS_MM.at(-1)
}

const rotuloCm = (mm) => {
  const cm = mm / 10
  return Number.isInteger(cm) ? String(cm) : cm.toFixed(1).replace('.', ',')
}

export function criarReguas({ tela, reguaH, reguaV, status }) {
  let cursor = null // { x, y } em mm a partir do corte

  function preparar(regua) {
    const r = regua.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    if (regua.width !== Math.round(r.width * dpr) || regua.height !== Math.round(r.height * dpr)) {
      regua.width = Math.round(r.width * dpr)
      regua.height = Math.round(r.height * dpr)
    }
    const ctx = regua.getContext('2d')
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const estilo = getComputedStyle(regua)
    ctx.clearRect(0, 0, r.width, r.height)
    ctx.fillStyle = estilo.backgroundColor
    ctx.fillRect(0, 0, r.width, r.height)
    ctx.strokeStyle = estilo.color
    ctx.fillStyle = estilo.color
    ctx.font = '10px Inter, sans-serif'
    ctx.lineWidth = 1
    return { ctx, r }
  }

  function desenhar() {
    if (!tela.area()) return
    const v = tela.vista()
    const passo = passoDaRegua(v.pxPorMm)
    const sub = passo / (passo >= 10 && String(passo).startsWith('2') ? 4 : 5)

    for (const [regua, horizontal] of [[reguaH, true], [reguaV, false]]) {
      const { ctx, r } = preparar(regua)
      const origem = horizontal ? v.corteX - r.left : v.corteY - r.top
      const comprimento = horizontal ? r.width : r.height
      const espessura = horizontal ? r.height : r.width
      const inicioMm = Math.floor(-origem / v.pxPorMm / sub) * sub
      const fimMm = (comprimento - origem) / v.pxPorMm
      ctx.beginPath()
      for (let mm = inicioMm; mm <= fimMm; mm += sub) {
        const pos = Math.round(origem + mm * v.pxPorMm) + 0.5
        const principal = Math.abs(mm / passo - Math.round(mm / passo)) < 1e-6
        const tam = principal ? espessura * 0.55 : espessura * 0.25
        if (horizontal) { ctx.moveTo(pos, espessura); ctx.lineTo(pos, espessura - tam) } else { ctx.moveTo(espessura, pos); ctx.lineTo(espessura - tam, pos) }
        if (principal) {
          const texto = rotuloCm(Math.round(mm))
          if (horizontal) ctx.fillText(texto, pos + 3, 10)
          else { ctx.save(); ctx.translate(10, pos + 3); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'right'; ctx.fillText(texto, 0, 0); ctx.restore() }
        }
      }
      ctx.stroke()
      if (cursor) { // marcador do cursor
        const pos = origem + (horizontal ? cursor.x : cursor.y) * v.pxPorMm
        ctx.fillStyle = '#e3111b'
        if (horizontal) ctx.fillRect(pos - 0.5, 0, 1.5, espessura)
        else ctx.fillRect(0, pos - 0.5, espessura, 1.5)
      }
    }
  }

  tela.aoMudarVista(desenhar)
  window.addEventListener('resize', desenhar)
  new ResizeObserver(desenhar).observe(reguaH)

  tela.canvas.on('mouse:move', (e) => {
    if (!tela.area()) return
    const p = tela.canvas.getScenePoint(e.e)
    const u = tela.area().unidadesPorMm
    cursor = { x: p.x / u - SANGRIA_MM, y: p.y / u - SANGRIA_MM }
    status.textContent = `X ${rotuloCm(Math.round(cursor.x))} · Y ${rotuloCm(Math.round(cursor.y))} cm`
    desenhar()
  })
  tela.canvas.on('mouse:out', () => { cursor = null; status.textContent = ''; desenhar() })

  return { desenhar }
}
