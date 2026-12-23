// Exporta a arte do editor em SVG e em PDF vetorial (jsPDF + svg2pdf.js).
// O PDF tem o tamanho final + sangria, em milímetros; textos vão com a fonte embutida, imagens vetoriais
// (SVG enviado pelo cliente) continuam vetoriais e fotos entram como imagem.
import { jsPDF } from 'jspdf'
import { svg2pdf } from 'svg2pdf.js'
import { registrarFontesNoPdf } from './fontes.js'
import { curvasTemporarias } from './texto.js'

/** Roda a tarefa com as camadas escondidas fora da exportação (como as guias, que já são excludeFromExport). */
export function semEscondidos(canvas, tarefa) {
  const escondidos = canvas.getObjects().filter((o) => o.visible === false && !o.excludeFromExport)
  escondidos.forEach((o) => { o.excludeFromExport = true })
  try { return tarefa() } finally { escondidos.forEach((o) => { o.excludeFromExport = false }) }
}

/** SVG só da área de trabalho, sem as guias e sem as camadas escondidas. */
export function gerarSvg(canvas, area) {
  return semEscondidos(canvas, () => canvas.toSVG({
    viewBox: { x: 0, y: 0, width: area.largura, height: area.altura },
    width: `${area.totalLarguraMm}mm`,
    height: `${area.totalAlturaMm}mm`,
  }))
}

/** SVG só com o contorno de corte (para a plotter). */
export function gerarSvgDoCorte(canvas, area) {
  const outros = canvas.getObjects().filter((o) => !o.corte && !o.excludeFromExport)
  outros.forEach((o) => { o.excludeFromExport = true })
  try { return gerarSvg(canvas, area) } finally { outros.forEach((o) => { o.excludeFromExport = false }) }
}

export const LADO_MAXIMO_PNG = 8000 // px: limite de memória do navegador

/** Pixels do PNG para o DPI pedido, limitado a LADO_MAXIMO_PNG no lado maior. */
export function pixelsDoPng(area, dpi) {
  const pol = (mm) => mm / 25.4
  const maior = Math.max(pol(area.totalLarguraMm), pol(area.totalAlturaMm)) * dpi
  const fator = Math.min(1, LADO_MAXIMO_PNG / maior)
  return { largura: Math.round(pol(area.totalLarguraMm) * dpi * fator), altura: Math.round(pol(area.totalAlturaMm) * dpi * fator), dpiReal: Math.round(dpi * fator) }
}

/** PNG da arte (sem guias e sem camadas escondidas); transparente = sem o fundo. */
export async function gerarPng(canvas, area, { dpi = 300, transparente = false } = {}) {
  const { largura } = pixelsDoPng(area, dpi)
  const ocultos = canvas.getObjects().filter((o) => o.papel === 'guia' || (transparente && o.papel === 'fundo'))
  ocultos.forEach((o) => o.set({ visible: false }))
  canvas.discardActiveObject()
  const zoom = canvas.getZoom()
  try {
    const url = canvas.toDataURL({ format: 'png', multiplier: largura / (area.largura * zoom) })
    return await (await fetch(url)).blob()
  } finally {
    ocultos.forEach((o) => o.set({ visible: true }))
    canvas.requestRenderAll()
  }
}

function fontesUsadas(objetos, usadas = new Set()) {
  for (const o of objetos) {
    if (o.excludeFromExport || o.visible === false) continue
    if (typeof o.text === 'string') usadas.add(`${o.fontFamily}|${o.fontWeight === 'bold' || Number(o.fontWeight) >= 600 ? 'bold' : 'normal'}`)
    if (o.getObjects) fontesUsadas(o.getObjects(), usadas)
  }
  return usadas
}

/** SVG para baixar: igual ao gerarSvg, com os textos em curva já convertidos em contorno. */
export async function gerarSvgFinal(canvas, area) {
  const desfazer = await curvasTemporarias(canvas)
  try { return gerarSvg(canvas, area) } finally { desfazer() }
}

export async function gerarPdf(canvas, area) {
  const desfazer = await curvasTemporarias(canvas)
  try { return await gerarPdfSemCurvas(canvas, area) } finally { desfazer(); canvas.requestRenderAll() }
}

async function gerarPdfSemCurvas(canvas, area) {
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
export function nomeDoPdf(nome, extensao = 'pdf') {
  const base = String(nome ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)
  return `${base || 'arte'}.${extensao}`
}
