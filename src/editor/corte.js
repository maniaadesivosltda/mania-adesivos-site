// Painel "Corte": gera o contorno de corte (linha magenta "CutContour") em volta da arte ou da seleção,
// afastado N mm, para adesivos recortados na plotter. O cálculo fica em contorno-corte.js.
import { Path } from 'fabric'
import { contornoDaMascara } from './contorno-corte.js'

export const COR_CORTE = '#ff00ff' // magenta: padrão das gráficas para a linha de corte (CutContour)
const LADO_MASCARA_PX = 1600
const ESPESSURA_CORTE_MM = 0.25

/** Máscara (alfa) dos objetos indicados, renderizada sem fundo, guias nem cortes antigos. */
function mascaraDosObjetos(tela, alvos) {
  const canvas = tela.canvas
  const area = tela.area()
  const escondidos = canvas.getObjects().filter((o) => o.visible !== false && (o.papel || o.corte || !alvos.includes(o)))
  escondidos.forEach((o) => o.set({ visible: false }))
  canvas.discardActiveObject()
  const k = LADO_MASCARA_PX / Math.max(area.largura, area.altura) // pixels por unidade
  let imagem
  try {
    const el = canvas.toCanvasElement(k * area.largura / canvas.getWidth())
    imagem = el.getContext('2d').getImageData(0, 0, el.width, el.height)
  } finally {
    escondidos.forEach((o) => o.set({ visible: true }))
  }
  return { imagem, k }
}

export function criarCorte({ tela, elemento, aviso }) {
  elemento.innerHTML = `
    <p class="texto-suave texto-pequeno">Para adesivo recortado: a linha magenta mostra onde a plotter vai cortar.</p>
    <label class="campo-linha">Afastamento<input type="number" id="afastamentoCorte" min="0" max="20" step="0.5" value="2" inputmode="decimal"><small>mm</small></label>
    <label class="caixa"><input type="checkbox" id="corteSoSelecao"><span>Só dos elementos selecionados</span></label>
    <button type="button" class="btn btn-claro" id="criarCorte">Criar contorno de corte</button>`

  const $ = (id) => elemento.querySelector(`#${id}`)

  function criar() {
    const area = tela.area()
    const soSelecao = $('corteSoSelecao').checked
    const alvos = (soSelecao ? tela.selecionados() : tela.objetos()).filter((o) => !o.corte && o.visible !== false)
    if (!alvos.length) return aviso(soSelecao ? 'Selecione os elementos primeiro.' : 'Adicione algo à arte primeiro.')
    const mm = Math.max(0, Math.min(20, Number(String($('afastamentoCorte').value).replace(',', '.')) || 0))
    const { imagem, k } = mascaraDosObjetos(tela, alvos)
    const raio = Math.round(mm * area.unidadesPorMm * k)
    const margem = raio + 2
    const largura = imagem.width + 2 * margem
    const altura = imagem.height + 2 * margem
    const mascara = new Uint8Array(largura * altura)
    for (let y = 0; y < imagem.height; y++) {
      for (let x = 0; x < imagem.width; x++) {
        if (imagem.data[(y * imagem.width + x) * 4 + 3] > 24) mascara[(y + margem) * largura + x + margem] = 1
      }
    }
    const d = contornoDaMascara(mascara, largura, altura, { raio, transformar: ([x, y]) => [(x - margem + 0.5) / k, (y - margem + 0.5) / k] })
    if (!d) return aviso('Não encontrei nada para contornar.')
    tela.objetos().filter((o) => o.corte).forEach((o) => tela.canvas.remove(o)) // um contorno por arte
    const contorno = new Path(d, {
      fill: '', stroke: COR_CORTE, strokeWidth: ESPESSURA_CORTE_MM * area.unidadesPorMm, strokeUniform: true,
      nome: 'Contorno de corte', corte: true,
    })
    tela.inserir(contorno, { centralizar: false })
    aviso('Contorno de corte criado')
  }

  $('criarCorte').addEventListener('click', criar)
  return { criar }
}
