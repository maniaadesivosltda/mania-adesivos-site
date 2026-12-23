// Fontes do editor (licenças em public/fontes/editor/ e docs/CREDITOS.md).
// Os mesmos arquivos TTF servem para desenhar na tela e para embutir no PDF (o texto continua vetorial).
import { urlPublica } from '../utils/caminhos.js'

export const FONTES = [
  { familia: 'Poppins', peso: 'normal', arquivo: 'Poppins-Regular.ttf' },
  { familia: 'Poppins', peso: 'bold', arquivo: 'Poppins-Bold.ttf' },
  { familia: 'Anton', peso: 'normal', arquivo: 'Anton-Regular.ttf' },
  { familia: 'Bebas Neue', peso: 'normal', arquivo: 'BebasNeue-Regular.ttf' },
  { familia: 'Pacifico', peso: 'normal', arquivo: 'Pacifico-Regular.ttf' },
  { familia: 'Lobster', peso: 'normal', arquivo: 'Lobster-Regular.ttf' },
  { familia: 'Permanent Marker', peso: 'normal', arquivo: 'PermanentMarker-Regular.ttf' },
]

export const FAMILIAS = [...new Set(FONTES.map((f) => f.familia))]
export const FONTE_PADRAO = 'Poppins'

/** A família tem versão em negrito? (as demais ficam só no peso normal). */
export const temNegrito = (familia) => FONTES.some((f) => f.familia === familia && f.peso === 'bold')

const caminho = (arquivo) => urlPublica(`fontes/editor/${arquivo}`)

/** Carrega todas as fontes no navegador, para o canvas desenhar com elas. */
export async function carregarFontesNaTela() {
  await Promise.all(FONTES.map(async (f) => {
    const face = new FontFace(f.familia, `url(${caminho(f.arquivo)})`, { weight: f.peso === 'bold' ? '700' : '400' })
    document.fonts.add(await face.load())
  }))
}

function paraBase64(buffer) {
  const bytes = new Uint8Array(buffer)
  let binario = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binario)
}

/** Registra no jsPDF só as fontes usadas na arte. */
export async function registrarFontesNoPdf(doc, usadas) {
  const necessarias = FONTES.filter((f) => usadas.has(`${f.familia}|${f.peso}`))
  await Promise.all(necessarias.map(async (f) => {
    const resposta = await fetch(caminho(f.arquivo))
    if (!resposta.ok) throw new Error('Não foi possível carregar a fonte.')
    doc.addFileToVFS(f.arquivo, paraBase64(await resposta.arrayBuffer()))
    doc.addFont(f.arquivo, f.familia, f.peso)
  }))
}
