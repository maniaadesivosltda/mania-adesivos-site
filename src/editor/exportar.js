// Exporta a arte do editor em SVG e em PDF vetorial (jsPDF + svg2pdf.js).
// O PDF tem o tamanho final + sangria, em milímetros; textos vão com a fonte embutida, imagens vetoriais
// (SVG enviado pelo cliente) continuam vetoriais e fotos entram como imagem.
import { jsPDF } from 'jspdf'
import { svg2pdf } from 'svg2pdf.js'
import { registrarFontesNoPdf } from './fontes.js'

/** SVG só da área de trabalho, sem as guias (excludeFromExport). */
export function gerarSvg(canvas, area) {
  return canvas.toSVG({
    viewBox: { x: 0, y: 0, width: area.largura, height: area.altura },
    width: `${area.totalLarguraMm}mm`,
    height: `${area.totalAlturaMm}mm`,
  })
}

function fontesUsadas(objetos, usadas = new Set()) {
  for (const o of objetos) {
    if (o.excludeFromExport) continue
    if (typeof o.text === 'string') usadas.add(`${o.fontFamily}|${o.fontWeight === 'bold' || Number(o.fontWeight) >= 600 ? 'bold' : 'normal'}`)
    if (o.getObjects) fontesUsadas(o.getObjects(), usadas)
  }
  return usadas
}

export async function gerarPdf(canvas, area) {
  const largura = area.totalLarguraMm
  const altura = area.totalAlturaMm
  const doc = new jsPDF({ unit: 'mm', format: [largura, altura], orientation: largura > altura ? 'landscape' : 'portrait', compress: true })
  await registrarFontesNoPdf(doc, fontesUsadas(canvas.getObjects()))
  const svg = new DOMParser().parseFromString(gerarSvg(canvas, area), 'image/svg+xml').documentElement
  await svg2pdf(svg, doc, { x: 0, y: 0, width: largura, height: altura })
  doc.setProperties({ title: 'Arte Mania Adesivos', creator: 'Mania Adesivos' })
  return doc.output('blob')
}

/** Nome de arquivo a partir do nome da arte: "Minha arte" → "minha-arte.pdf". */
export function nomeDoPdf(nome) {
  const base = String(nome ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)
  return `${base || 'arte'}.pdf`
}
