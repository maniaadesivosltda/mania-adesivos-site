// Ferramenta Caneta (estilo Bézier do Corel/Illustrator): clique cria ponto reto, clique e arraste cria curva,
// clicar no primeiro ponto fecha a forma; Enter, duplo clique ou trocar de ferramenta terminam o traço aberto.
import { Path } from 'fabric'

const PERTO_PX = 9

/** Pontos da caneta → caminho SVG. ponto = { x, y, entrada?, saida? } (alças das curvas). */
export function caminhoDaCaneta(pontos, fechado = false) {
  if (!pontos.length) return ''
  const n = (v) => Math.round(v * 100) / 100
  const segmento = (a, b) => (a.saida || b.entrada
    ? ` C ${n((a.saida ?? a).x)} ${n((a.saida ?? a).y)} ${n((b.entrada ?? b).x)} ${n((b.entrada ?? b).y)} ${n(b.x)} ${n(b.y)}`
    : ` L ${n(b.x)} ${n(b.y)}`)
  let d = `M ${n(pontos[0].x)} ${n(pontos[0].y)}`
  for (let i = 1; i < pontos.length; i++) d += segmento(pontos[i - 1], pontos[i])
  if (fechado && pontos.length > 2) d += `${segmento(pontos.at(-1), pontos[0])} Z`
  return d
}

export function criarCaneta({ tela, corAtual }) {
  const canvas = tela.canvas
  let ativa = false
  let pontos = []
  let arrastando = false
  let cursor = null
  let previa = null

  const perto = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * tela.escala() <= PERTO_PX

  function desenharPrevia() {
    if (previa) canvas.remove(previa)
    previa = null
    if (!pontos.length) return canvas.requestRenderAll()
    const lista = cursor && !arrastando ? [...pontos, cursor] : pontos
    previa = new Path(caminhoDaCaneta(lista), {
      fill: '', stroke: '#2a7de1', strokeWidth: 1.5, strokeUniform: true, objectCaching: false,
      selectable: false, evented: false, excludeFromExport: true, papel: 'rascunho',
    })
    canvas.add(previa)
    canvas.requestRenderAll()
  }

  function terminar(fechado = false) {
    if (previa) canvas.remove(previa)
    previa = null
    const lista = pontos
    pontos = []
    cursor = null
    arrastando = false
    if (lista.length < 2) return canvas.requestRenderAll()
    const largura = Math.max(2, tela.tamanhoBase() * 0.006)
    const forma = new Path(caminhoDaCaneta(lista, fechado), fechado
      ? { fill: corAtual() || '#e3111b', nome: 'Forma da caneta' }
      : { fill: '', stroke: corAtual() || '#292a2d', strokeWidth: largura, strokeLineCap: 'round', strokeLineJoin: 'round', nome: 'Traço da caneta' })
    canvas.add(forma)
    tela.manterGuiasNaFrente()
    canvas.requestRenderAll()
    tela.registrar()
  }

  canvas.on('mouse:down', (e) => {
    if (!ativa) return
    const p = canvas.getScenePoint(e.e)
    if (pontos.length > 2 && perto(p, pontos[0])) return terminar(true)
    pontos.push({ x: p.x, y: p.y })
    arrastando = true
    desenharPrevia()
  })
  canvas.on('mouse:move', (e) => {
    if (!ativa || !pontos.length) return
    const p = canvas.getScenePoint(e.e)
    if (arrastando) {
      const ultimo = pontos.at(-1)
      if (Math.hypot(p.x - ultimo.x, p.y - ultimo.y) * tela.escala() > 3) {
        ultimo.saida = { x: p.x, y: p.y }
        ultimo.entrada = { x: 2 * ultimo.x - p.x, y: 2 * ultimo.y - p.y }
      }
    } else {
      cursor = { x: p.x, y: p.y }
    }
    desenharPrevia()
  })
  canvas.on('mouse:up', () => { if (ativa) arrastando = false })
  canvas.on('mouse:dblclick', () => {
    if (!ativa) return
    pontos.pop() // o duplo clique acrescentou um ponto repetido
    terminar(false)
  })
  document.addEventListener('keydown', (e) => {
    if (!ativa || !pontos.length) return
    if (e.key === 'Enter') { e.preventDefault(); terminar(false) }
    if (e.key === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); pontos.pop(); desenharPrevia() }
  }, true)

  return {
    iniciar() { ativa = true },
    parar() { ativa = false; terminar(false) },
  }
}
