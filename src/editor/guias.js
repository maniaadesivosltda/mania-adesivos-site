// Grade de 1 cm e encaixe (snap): ao arrastar, o objeto "gruda" nas bordas e no centro da área,
// na margem de segurança e nas bordas/centros dos outros objetos. Linhas magenta mostram o encaixe.
import { SANGRIA_MM, MARGEM_SEGURANCA_MM } from './medidas.js'

const DISTANCIA_PX = 7 // na tela
const COR_ENCAIXE = '#ff00aa'

/** Encaixe em uma dimensão: a menor distância entre as posições do objeto e as linhas-alvo, se perto. */
export function melhorEncaixe(posicoes, alvos, limite) {
  let melhor = null
  for (const p of posicoes) {
    for (const a of alvos) {
      const d = a - p
      if (Math.abs(d) <= limite && (!melhor || Math.abs(d) < Math.abs(melhor.delta))) melhor = { delta: d, linha: a }
    }
  }
  return melhor
}

export function criarGuias({ tela, opcoes }) {
  const canvas = tela.canvas
  let linhas = { x: null, y: null }

  function alvosDoDocumento() {
    const a = tela.area()
    const u = a.unidadesPorMm
    const xs = [SANGRIA_MM, SANGRIA_MM + MARGEM_SEGURANCA_MM, a.totalLarguraMm - SANGRIA_MM, a.totalLarguraMm - SANGRIA_MM - MARGEM_SEGURANCA_MM, a.totalLarguraMm / 2].map((mm) => mm * u)
    const ys = [SANGRIA_MM, SANGRIA_MM + MARGEM_SEGURANCA_MM, a.totalAlturaMm - SANGRIA_MM, a.totalAlturaMm - SANGRIA_MM - MARGEM_SEGURANCA_MM, a.totalAlturaMm / 2].map((mm) => mm * u)
    return { xs, ys }
  }

  canvas.on('object:moving', (e) => {
    linhas = { x: null, y: null }
    if (!opcoes.encaixe || !tela.area()) return
    const alvo = e.target
    const movidos = new Set(alvo.getObjects?.() ?? [])
    movidos.add(alvo)
    const { xs, ys } = alvosDoDocumento()
    for (const o of tela.objetos()) {
      if (movidos.has(o) || o.visible === false) continue
      const c = o.getBoundingRect()
      xs.push(c.left, c.left + c.width / 2, c.left + c.width)
      ys.push(c.top, c.top + c.height / 2, c.top + c.height)
    }
    const c = alvo.getBoundingRect()
    const limite = DISTANCIA_PX / tela.escala()
    const ex = melhorEncaixe([c.left, c.left + c.width / 2, c.left + c.width], xs, limite)
    const ey = melhorEncaixe([c.top, c.top + c.height / 2, c.top + c.height], ys, limite)
    if (ex) { alvo.set({ left: alvo.left + ex.delta }); linhas.x = ex.linha }
    if (ey) { alvo.set({ top: alvo.top + ey.delta }); linhas.y = ey.linha }
    alvo.setCoords()
  })
  canvas.on('mouse:up', () => { if (linhas.x != null || linhas.y != null) { linhas = { x: null, y: null }; canvas.requestRenderAll() } })

  canvas.on('after:render', ({ ctx }) => {
    if (ctx !== canvas.getContext() || !tela.area()) return
    const a = tela.area()
    const e = tela.escala()
    ctx.save()
    if (opcoes.grade) {
      const u = a.unidadesPorMm
      let passoMm = 10
      while (passoMm * u * e < 8) passoMm *= 5 // grade densa demais: 5 cm, 25 cm…
      ctx.strokeStyle = 'rgba(42, 125, 225, .18)'
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let mm = SANGRIA_MM; mm <= a.totalLarguraMm; mm += passoMm) { const x = Math.round(mm * u * e) + 0.5; ctx.moveTo(x, 0); ctx.lineTo(x, a.altura * e) }
      for (let mm = SANGRIA_MM; mm <= a.totalAlturaMm; mm += passoMm) { const y = Math.round(mm * u * e) + 0.5; ctx.moveTo(0, y); ctx.lineTo(a.largura * e, y) }
      ctx.stroke()
    }
    ctx.strokeStyle = COR_ENCAIXE
    ctx.lineWidth = 1
    ctx.beginPath()
    if (linhas.x != null) { const x = Math.round(linhas.x * e) + 0.5; ctx.moveTo(x, 0); ctx.lineTo(x, a.altura * e) }
    if (linhas.y != null) { const y = Math.round(linhas.y * e) + 0.5; ctx.moveTo(0, y); ctx.lineTo(a.largura * e, y) }
    ctx.stroke()
    ctx.restore()
  })

  return { atualizar: () => canvas.requestRenderAll() }
}
