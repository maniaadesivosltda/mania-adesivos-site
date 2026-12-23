// Texto avançado: curvatura (texto em arco) e "Converter em curvas" (contornos das letras com opentype.js).
// Com o texto em curvas, a gráfica não depende da fonte para imprimir ou cortar.
import { Path } from 'fabric'
import { arquivoDaFonte, caminhoDaFonte } from './fontes.js'

const ehTexto = (o) => typeof o?.text === 'string'
const MAIOR_ANGULO = Math.PI * 1.8 // curvatura 100 = quase um círculo inteiro

/**
 * Arco para um texto de comprimento L (unidades) e curvatura c (-100 a 100; positivo = arco para cima).
 * @returns {{ raio: number, angulo: number, d: string } | null} d = caminho SVG da esquerda para a direita
 */
export function arcoDoTexto(L, c) {
  if (!c || !L) return null
  const angulo = (Math.abs(c) / 100) * MAIOR_ANGULO
  const raio = L / angulo
  const meio = angulo / 2
  const x = raio * Math.sin(meio)
  const y = raio * Math.cos(meio)
  const grande = angulo > Math.PI ? 1 : 0
  const arred = (v) => Math.round(v * 100) / 100
  const d = c > 0
    ? `M ${arred(-x)} ${arred(-y)} A ${arred(raio)} ${arred(raio)} 0 ${grande} 1 ${arred(x)} ${arred(-y)}`
    : `M ${arred(-x)} ${arred(y)} A ${arred(raio)} ${arred(raio)} 0 ${grande} 0 ${arred(x)} ${arred(y)}`
  return { raio, angulo, d }
}

/** Largura do texto sem curva (uma linha). */
function larguraReta(o) {
  const path = o.path
  o.set({ path: null })
  o.initDimensions()
  const largura = o.width
  if (path) o.set({ path })
  return largura
}

/** Aplica a curvatura num texto de uma linha. Devolve false se o texto tiver várias linhas. */
export function aplicarCurvatura(o, c) {
  if (!ehTexto(o)) return false
  if (o.text.includes('\n') && c) return false
  const centro = o.getCenterPoint()
  const arco = arcoDoTexto(larguraReta(o), Number(c))
  o.set({ curvatura: Number(c) || 0, path: arco ? new Path(arco.d, { visible: false }) : null, pathAlign: 'baseline', pathSide: 'left', pathStartOffset: 0 })
  o.initDimensions()
  o.setPositionByOrigin(centro, 'center', 'center')
  o.setCoords()
  return true
}

// ---------- Converter em curvas ----------
const fontesOpentype = new Map()

async function fonteOpentype(familia, peso) {
  const arquivo = arquivoDaFonte(familia, peso)
  if (!arquivo) throw new Error('Fonte desconhecida')
  if (!fontesOpentype.has(arquivo)) {
    fontesOpentype.set(arquivo, (async () => {
      const { parse } = await import('opentype.js')
      const resposta = await fetch(caminhoDaFonte(arquivo))
      if (!resposta.ok) throw new Error('Não foi possível carregar a fonte.')
      return parse(await resposta.arrayBuffer())
    })().catch((e) => { fontesOpentype.delete(arquivo); throw e }))
  }
  return fontesOpentype.get(arquivo)
}

/** Comandos opentype → texto SVG, aplicando uma transformação a cada ponto. */
function comandosParaD(comandos, transformar) {
  const n = (v) => Math.round(v * 100) / 100
  const p = (x, y) => { const [a, b] = transformar(x, y); return `${n(a)} ${n(b)}` }
  return comandos.map((c) => {
    if (c.type === 'M') return `M ${p(c.x, c.y)}`
    if (c.type === 'L') return `L ${p(c.x, c.y)}`
    if (c.type === 'Q') return `Q ${p(c.x1, c.y1)} ${p(c.x, c.y)}`
    if (c.type === 'C') return `C ${p(c.x1, c.y1)} ${p(c.x2, c.y2)} ${p(c.x, c.y)}`
    return 'Z'
  }).join(' ')
}

/** Contorno das letras (d do SVG), na mesma geometria do texto (sem escala/rotação do objeto). */
export async function contornoDoTexto(o) {
  const fonte = await fonteOpentype(o.fontFamily, o.fontWeight === 'bold' ? 'bold' : 'normal')
  const tamanho = o.fontSize
  const espaco = ((o.charSpacing ?? 0) / 1000) * tamanho
  const escala = tamanho / fonte.unitsPerEm
  const glifos = (linha) => fonte.stringToGlyphs(linha).map((g) => ({ g, avanco: g.advanceWidth * escala + espaco }))

  if (o.path && o.curvatura) {
    const itens = glifos(o.text)
    const L = itens.reduce((s, i) => s + i.avanco, 0)
    const { raio } = arcoDoTexto(L, o.curvatura)
    let s = 0
    const partes = itens.map(({ g, avanco }) => {
      const meio = s + avanco / 2
      s += avanco
      const alfa = o.curvatura > 0 ? -Math.PI / 2 + (meio - L / 2) / raio : Math.PI / 2 - (meio - L / 2) / raio
      const fi = o.curvatura > 0 ? alfa + Math.PI / 2 : alfa - Math.PI / 2
      const [cx, cy] = [raio * Math.cos(alfa), raio * Math.sin(alfa)]
      const cos = Math.cos(fi)
      const sen = Math.sin(fi)
      return comandosParaD(g.getPath(-avanco / 2 + espaco / 2, 0, tamanho).commands, (x, y) => [cx + x * cos - y * sen, cy + x * sen + y * cos])
    })
    return partes.join(' ')
  }

  const linhas = o.text.split('\n')
  const larguras = linhas.map((l) => glifos(l).reduce((s, i) => s + i.avanco, 0))
  const maior = Math.max(...larguras)
  const entrelinha = tamanho * (o.lineHeight ?? 1.16) * 1.13
  return linhas.map((linha, i) => {
    const deslocamento = { center: (maior - larguras[i]) / 2, right: maior - larguras[i] }[o.textAlign] ?? 0
    let x = deslocamento
    return glifos(linha).map(({ g, avanco }) => {
      const d = comandosParaD(g.getPath(x, i * entrelinha, tamanho).commands, (a, b) => [a, b])
      x += avanco
      return d
    }).join(' ')
  }).join(' ')
}

function formaDoTexto(o, d) {
  const forma = new Path(d, {
    fill: o.fill, stroke: o.stroke, strokeWidth: o.strokeWidth, strokeDashArray: o.strokeDashArray, opacity: o.opacity, shadow: o.shadow,
    scaleX: o.scaleX, scaleY: o.scaleY, angle: o.angle, flipX: o.flipX, flipY: o.flipY, nome: `${o.nome || o.text.slice(0, 24)} (curvas)`,
  })
  forma.setPositionByOrigin(o.getCenterPoint(), 'center', 'center')
  return forma
}

/**
 * Texto em curva não sai certo no SVG/PDF: durante a exportação ele vira contorno (e volta depois).
 * @returns {Promise<() => void>} função que desfaz a troca
 */
export async function curvasTemporarias(canvas) {
  const trocas = []
  for (const o of canvas.getObjects()) {
    if (!ehTexto(o) || !o.curvatura || !o.path || o.visible === false) continue
    const forma = formaDoTexto(o, await contornoDoTexto(o))
    const posicao = canvas.getObjects().indexOf(o)
    canvas.remove(o)
    canvas.insertAt(posicao, forma)
    trocas.push([o, forma])
  }
  return () => {
    for (const [o, forma] of trocas) {
      const posicao = canvas.getObjects().indexOf(forma)
      canvas.remove(forma)
      canvas.insertAt(posicao, o)
    }
  }
}

/** Troca o texto selecionado por uma forma com o contorno das letras. */
export async function converterEmCurvas(tela) {
  const o = tela.selecionado()
  if (!ehTexto(o)) return null
  const forma = formaDoTexto(o, await contornoDoTexto(o))
  const posicao = tela.canvas.getObjects().indexOf(o)
  tela.canvas.discardActiveObject()
  tela.canvas.remove(o)
  tela.canvas.insertAt(posicao, forma)
  tela.canvas.setActiveObject(forma)
  tela.canvas.requestRenderAll()
  tela.registrar()
  return forma
}
