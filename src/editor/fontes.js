// Fontes do editor (licenças em public/fontes/editor/ e docs/CREDITOS.md).
// Os mesmos arquivos TTF servem para desenhar na tela e para embutir no PDF (o texto continua vetorial).
// Cada fonte só é baixada quando aparece na arte ou é escolhida na lista.
import { urlPublica } from '../utils/caminhos.js'

/** família → { categoria, arquivos: { normal, bold? } } */
const CATALOGO = {
  Poppins: { categoria: 'Sem serifa', arquivos: { normal: 'Poppins-Regular.ttf', bold: 'Poppins-Bold.ttf' } },
  Lato: { categoria: 'Sem serifa', arquivos: { normal: 'Lato-Regular.ttf', bold: 'Lato-Bold.ttf' } },
  Kanit: { categoria: 'Sem serifa', arquivos: { normal: 'Kanit-Regular.ttf', bold: 'Kanit-Bold.ttf' } },
  Righteous: { categoria: 'Sem serifa', arquivos: { normal: 'Righteous-Regular.ttf' } },
  'Archivo Black': { categoria: 'Impacto', arquivos: { normal: 'ArchivoBlack-Regular.ttf' } },
  Anton: { categoria: 'Impacto', arquivos: { normal: 'Anton-Regular.ttf' } },
  'Bebas Neue': { categoria: 'Impacto', arquivos: { normal: 'BebasNeue-Regular.ttf' } },
  'Russo One': { categoria: 'Impacto', arquivos: { normal: 'RussoOne-Regular.ttf' } },
  'Black Ops One': { categoria: 'Impacto', arquivos: { normal: 'BlackOpsOne-Regular.ttf' } },
  Staatliches: { categoria: 'Impacto', arquivos: { normal: 'Staatliches-Regular.ttf' } },
  Bungee: { categoria: 'Impacto', arquivos: { normal: 'Bungee-Regular.ttf' } },
  'Titan One': { categoria: 'Impacto', arquivos: { normal: 'TitanOne-Regular.ttf' } },
  'Luckiest Guy': { categoria: 'Impacto', arquivos: { normal: 'LuckiestGuy-Regular.ttf' } },
  Bangers: { categoria: 'Impacto', arquivos: { normal: 'Bangers-Regular.ttf' } },
  'Alfa Slab One': { categoria: 'Com serifa', arquivos: { normal: 'AlfaSlabOne-Regular.ttf' } },
  'Abril Fatface': { categoria: 'Com serifa', arquivos: { normal: 'AbrilFatface-Regular.ttf' } },
  Pacifico: { categoria: 'Manuscrita', arquivos: { normal: 'Pacifico-Regular.ttf' } },
  Lobster: { categoria: 'Manuscrita', arquivos: { normal: 'Lobster-Regular.ttf' } },
  Courgette: { categoria: 'Manuscrita', arquivos: { normal: 'Courgette-Regular.ttf' } },
  Satisfy: { categoria: 'Manuscrita', arquivos: { normal: 'Satisfy-Regular.ttf' } },
  'Great Vibes': { categoria: 'Manuscrita', arquivos: { normal: 'GreatVibes-Regular.ttf' } },
  'Permanent Marker': { categoria: 'Manuscrita', arquivos: { normal: 'PermanentMarker-Regular.ttf' } },
  Monoton: { categoria: 'Decorativa', arquivos: { normal: 'Monoton-Regular.ttf' } },
}

export const FONTES = Object.entries(CATALOGO).flatMap(([familia, f]) =>
  Object.entries(f.arquivos).map(([peso, arquivo]) => ({ familia, peso, arquivo, categoria: f.categoria })))
export const FAMILIAS = Object.keys(CATALOGO)
export const CATEGORIAS = [...new Set(Object.values(CATALOGO).map((f) => f.categoria))]
export const familiasDaCategoria = (categoria) => FAMILIAS.filter((f) => CATALOGO[f].categoria === categoria)
export const FONTE_PADRAO = 'Poppins'

/** A família tem versão em negrito? (as demais ficam só no peso normal). */
export const temNegrito = (familia) => Boolean(CATALOGO[familia]?.arquivos.bold)
export const pesoDisponivel = (familia, peso) => (peso === 'bold' && temNegrito(familia) ? 'bold' : 'normal')
export const arquivoDaFonte = (familia, peso = 'normal') => CATALOGO[familia]?.arquivos[pesoDisponivel(familia, peso)] ?? null

export const caminhoDaFonte = (arquivo) => urlPublica(`fontes/editor/${arquivo}`)

const carregadas = new Map()

/** Baixa uma família (todos os pesos) para o canvas desenhar com ela. */
export function carregarFonte(familia) {
  if (!CATALOGO[familia]) return Promise.resolve()
  if (!carregadas.has(familia)) {
    carregadas.set(familia, Promise.all(FONTES.filter((f) => f.familia === familia).map(async (f) => {
      const face = new FontFace(f.familia, `url(${caminhoDaFonte(f.arquivo)})`, { weight: f.peso === 'bold' ? '700' : '400' })
      document.fonts.add(await face.load())
    })).catch((erro) => { carregadas.delete(familia); throw erro }))
  }
  return carregadas.get(familia)
}

/** Famílias usadas num projeto salvo (JSON do Fabric), inclusive dentro de grupos. */
export function familiasDoProjeto(projeto) {
  const usadas = new Set()
  const visitar = (lista = []) => lista.forEach((o) => {
    if (o?.fontFamily) usadas.add(o.fontFamily)
    if (o?.objects) visitar(o.objects)
  })
  visitar(projeto?.objects)
  return [...usadas]
}

/** Fonte padrão + as fontes de um projeto (antes de abrir, para os textos medirem certo). */
export const carregarFontesNaTela = (projeto) =>
  Promise.all([FONTE_PADRAO, ...familiasDoProjeto(projeto)].map((f) => carregarFonte(f).catch(() => {})))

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
    const resposta = await fetch(caminhoDaFonte(f.arquivo))
    if (!resposta.ok) throw new Error('Não foi possível carregar a fonte.')
    doc.addFileToVFS(f.arquivo, paraBase64(await resposta.arrayBuffer()))
    doc.addFont(f.arquivo, f.familia, f.peso)
  }))
}
