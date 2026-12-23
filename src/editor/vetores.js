// Operações vetoriais do modo avançado: unir, interseção, subtrair e excluir sobreposição (paper.js),
// converter formas em caminho e editar nós (pontos e alças) de caminhos e polígonos.
import { Path, Polygon, Polyline, controlsUtils } from 'fabric'

const NOMES_OPERACAO = { unir: 'União', intersecao: 'Interseção', subtrair: 'Recorte', excluir: 'Exclusão' }
const ehTexto = (o) => typeof o?.text === 'string'
const ehImagem = (o) => o?.isType?.('image')

let paperPronto = null
async function carregarPaper() {
  if (!paperPronto) {
    paperPronto = import('paper/dist/paper-core').then((m) => {
      const paper = m.default ?? m
      paper.setup(new paper.Size(1, 1))
      return paper
    })
  }
  return paperPronto
}

/** Objeto Fabric (em coordenadas da arte) → um PathItem do paper.js. */
function paraPaper(paper, o) {
  const item = paper.project.importSVG(`<svg xmlns="http://www.w3.org/2000/svg">${o.toSVG()}</svg>`, { expandShapes: true, insert: false })
  const pecas = item.getItems({
    match: (i) => i instanceof paper.CompoundPath || (i instanceof paper.Path && !(i.parent instanceof paper.CompoundPath)),
  }).map((i) => {
    const c = i.clone({ insert: false })
    c.matrix = new paper.Matrix()
    c.transform(i.globalMatrix)
    return c
  })
  if (!pecas.length) return null
  return pecas.reduce((a, b) => a.unite(b, { insert: false }))
}

/** Estilo que a forma resultante herda do objeto de baixo. */
const estiloDe = (o) => ({
  fill: o.fill, stroke: o.stroke, strokeWidth: o.strokeWidth, strokeDashArray: o.strokeDashArray, opacity: o.opacity, shadow: o.shadow,
})

function trocar(tela, originais, nova) {
  const canvas = tela.canvas
  const posicao = Math.min(...originais.map((o) => canvas.getObjects().indexOf(o)))
  canvas.discardActiveObject()
  originais.forEach((o) => canvas.remove(o))
  canvas.insertAt(posicao, nova)
  canvas.setActiveObject(nova)
  canvas.requestRenderAll()
  tela.registrar()
  return nova
}

/** unir | intersecao | subtrair (os de cima recortam o de baixo) | excluir */
export async function operacaoBooleana(tela, operacao) {
  const canvas = tela.canvas
  const lista = [...tela.selecionados()].sort((a, b) => canvas.getObjects().indexOf(a) - canvas.getObjects().indexOf(b))
  if (lista.length < 2) throw new Error('Selecione duas ou mais formas.')
  if (lista.some((o) => ehTexto(o) || ehImagem(o))) throw new Error('Converta os textos em curvas antes. Imagens não entram nessa operação.')
  const paper = await carregarPaper()
  canvas.discardActiveObject() // coordenadas absolutas
  const caminhos = lista.map((o) => paraPaper(paper, o))
  if (caminhos.some((c) => !c)) throw new Error('Não foi possível usar uma das formas.')
  const metodo = { unir: 'unite', intersecao: 'intersect', subtrair: 'subtract', excluir: 'exclude' }[operacao]
  const resultado = caminhos.reduce((a, b) => a[metodo](b, { insert: false }))
  const d = resultado.pathData
  if (!d) throw new Error('As formas não se sobrepõem: o resultado ficou vazio.')
  return trocar(tela, lista, new Path(d, { ...estiloDe(lista[0]), fillRule: 'evenodd', nome: NOMES_OPERACAO[operacao] }))
}

/** Retângulo, círculo, polígono… → caminho editável nó a nó. */
export async function formaEmCaminho(tela) {
  const o = tela.selecionado()
  if (!o || ehTexto(o) || ehImagem(o) || o.isType('path')) return null
  const paper = await carregarPaper()
  const caminho = paraPaper(paper, o)
  if (!caminho) throw new Error('Não foi possível converter esta forma.')
  tela.canvas.discardActiveObject()
  return trocar(tela, [o], new Path(caminho.pathData, { ...estiloDe(o), nome: `${o.nome || 'Forma'} (curvas)` }))
}

// ---------- Editar nós ----------
const controlesOriginais = new WeakMap()

export const podeEditarNos = (o) => o instanceof Path || o instanceof Polygon || o instanceof Polyline

export function alternarNos(tela) {
  const o = tela.selecionado()
  if (!podeEditarNos(o)) return false
  if (controlesOriginais.has(o)) {
    sairDosNos(o)
  } else {
    controlesOriginais.set(o, o.controls)
    o.controls = o instanceof Path
      ? controlsUtils.createPathControls(o, { sizeX: 9, sizeY: 9, controlPointStyle: { controlFill: '#2a7de1', controlStroke: '#ffffff' }, pointStyle: { controlFill: '#ffffff', controlStroke: '#e3111b' } })
      : controlsUtils.createPolyControls(o, { sizeX: 9, sizeY: 9 })
    o.set({ hasBorders: false, editandoNos: true })
  }
  o.setCoords()
  tela.canvas.requestRenderAll()
  return controlesOriginais.has(o)
}

function sairDosNos(o) {
  if (!controlesOriginais.has(o)) return
  o.controls = controlesOriginais.get(o)
  controlesOriginais.delete(o)
  o.set({ hasBorders: true, editandoNos: false })
  o.setCoords()
}

/** Ao trocar de seleção, os nós voltam ao normal. */
export function ligarSaidaDosNos(canvas) {
  canvas.on('selection:cleared', ({ deselected = [] }) => deselected.forEach(sairDosNos))
  canvas.on('selection:updated', ({ deselected = [] }) => deselected.forEach(sairDosNos))
}
