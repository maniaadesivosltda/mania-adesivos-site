// Abrir arquivos no editor: SVG continua vetorial; PNG/JPG/WEBP entram como imagem;
// PDF e AI (salvo com compatibilidade PDF) entram como imagem da 1ª página (pdf.js);
// PSD entra com as camadas visíveis como imagens agrupadas (ag-psd).
// CDR e EPS não abrem no navegador: o cliente envia o arquivo para a equipe pelo orçamento.
import { FabricImage, Group } from 'fabric'

export const IMPORTAR_MAXIMO_MB = 25
const LADO_RENDER_PDF = 2400 // px no lado maior da página do PDF
const MAXIMO_CAMADAS_PSD = 40

const extensao = (nome) => (String(nome).toLowerCase().match(/\.([a-z0-9]+)$/) ?? [])[1] ?? ''
export const TIPOS_IMPORTAR = { svg: 'vetor', png: 'imagem', jpg: 'imagem', jpeg: 'imagem', webp: 'imagem', pdf: 'pdf', ai: 'pdf', psd: 'psd' }
export const SEM_SUPORTE = { cdr: 'CorelDRAW', eps: 'EPS', cmx: 'CorelDRAW' }

/** Tipo do arquivo para o editor (vetor, imagem, pdf, psd) ou um erro em português. */
export function tipoParaImportar(nome, tamanhoBytes) {
  const ext = extensao(nome)
  if (SEM_SUPORTE[ext]) return { erro: `Arquivos ${SEM_SUPORTE[ext]} (.${ext}) não abrem no navegador. Exporte em PDF ou SVG, ou envie o arquivo para a equipe pelo orçamento.` }
  if (!TIPOS_IMPORTAR[ext]) return { erro: 'Formato não aceito. Use SVG, PNG, JPG, WEBP, PDF, AI ou PSD.' }
  if (tamanhoBytes > IMPORTAR_MAXIMO_MB * 1024 * 1024) return { erro: `O arquivo passa de ${IMPORTAR_MAXIMO_MB} MB.` }
  return { tipo: TIPOS_IMPORTAR[ext] }
}

const nomeSemExtensao = (nome) => nome.replace(/\.[a-z0-9]+$/i, '').slice(0, 40)

async function primeiraPaginaDoPdf(arquivo) {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  const documento = await pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()), isEvalSupported: false }).promise
  try {
    const pagina = await documento.getPage(1)
    const base = pagina.getViewport({ scale: 1 })
    const vista = pagina.getViewport({ scale: LADO_RENDER_PDF / Math.max(base.width, base.height) })
    const tela = Object.assign(document.createElement('canvas'), { width: Math.round(vista.width), height: Math.round(vista.height) })
    await pagina.render({ canvas: tela, canvasContext: tela.getContext('2d'), viewport: vista, background: 'rgba(0,0,0,0)' }).promise
    return { url: tela.toDataURL('image/png'), paginas: documento.numPages }
  } finally {
    documento.destroy()
  }
}

async function camadasDoPsd(arquivo) {
  const { readPsd } = await import('ag-psd')
  const psd = readPsd(await arquivo.arrayBuffer(), { skipThumbnail: true })
  const folhas = []
  const visitar = (lista = []) => {
    for (const c of lista) {
      if (c.hidden) continue
      if (c.children) visitar(c.children)
      else if (c.canvas && c.canvas.width && c.canvas.height) folhas.push(c)
    }
  }
  visitar(psd.children)
  return { psd, folhas }
}

/** Endereço da imagem arrastada de outra aba (lista de links ou <img> no HTML arrastado). */
export function urlArrastada(dados) {
  const html = dados.getData('text/html')
  const src = html && new DOMParser().parseFromString(html, 'text/html').querySelector('img')?.getAttribute('src')
  const url = src || dados.getData('text/uri-list').split('\n').find((l) => l && !l.startsWith('#')) || dados.getData('text/plain')
  return /^(https?:|data:image\/)/i.test(url?.trim() ?? '') ? url.trim() : null
}

/** Baixa a imagem de outro site. Sites que bloqueiam o uso fora deles (CORS) dão erro com instrução. */
export async function arquivoDaUrl(url) {
  let resposta
  try {
    resposta = await fetch(url, { mode: 'cors', credentials: 'omit' })
  } catch {
    throw new Error('Esse site não deixa usar a imagem direto. Salve a imagem no computador e arraste o arquivo.')
  }
  if (!resposta.ok) throw new Error('Não foi possível baixar essa imagem.')
  const blob = await resposta.blob()
  const tipo = blob.type.split(';')[0]
  const extensao = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/svg+xml': 'svg', 'image/gif': 'png' }[tipo]
  if (!extensao) throw new Error('O que foi arrastado não é uma imagem aceita (PNG, JPG, WEBP ou SVG).')
  const base = decodeURIComponent(url.startsWith('data:') ? 'imagem' : new URL(url).pathname.split('/').pop() || 'imagem').replace(/\.[a-z0-9]+$/i, '') || 'imagem'
  return new File([blob], `${base.slice(0, 40)}.${extensao}`, { type: tipo === 'image/gif' ? 'image/png' : tipo })
}

/** Abre o arquivo e insere na arte. Lança Error com mensagem para o cliente. */
export async function abrirArquivoNoEditor(tela, arquivo) {
  const { tipo, erro } = tipoParaImportar(arquivo.name, arquivo.size)
  if (erro) throw new Error(erro)
  const nome = nomeSemExtensao(arquivo.name)
  try {
    if (tipo === 'vetor' || tipo === 'imagem') return await tela.adicionarImagem(arquivo)
    if (tipo === 'pdf') {
      const { url, paginas } = await primeiraPaginaDoPdf(arquivo)
      const objeto = await tela.adicionarImagemUrl(url, nome)
      return paginas > 1 ? Object.assign(objeto, { avisoImportacao: `Só a 1ª de ${paginas} páginas foi aberta.` }) : objeto
    }
    const { psd, folhas } = await camadasDoPsd(arquivo)
    if (!folhas.length || folhas.length > MAXIMO_CAMADAS_PSD) {
      if (!psd.canvas) throw new Error('vazio')
      return await tela.adicionarImagemUrl(psd.canvas.toDataURL('image/png'), nome)
    }
    const imagens = await Promise.all(folhas.map(async (c) => {
      const img = await FabricImage.fromURL(c.canvas.toDataURL('image/png'))
      img.set({ left: c.left ?? 0, top: c.top ?? 0, originX: 'left', originY: 'top', opacity: c.opacity ?? 1, nome: String(c.name ?? 'Camada').slice(0, 40) })
      return img
    }))
    const grupo = new Group(imagens, { nome })
    grupo.scaleToWidth(tela.tamanhoBase() * 0.6)
    grupo.set({ originX: 'center', originY: 'center' })
    return tela.inserir(grupo)
  } catch (e) {
    if (e instanceof Error && /não abrem|não aceito|passa de/.test(e.message)) throw e
    throw new Error('Não foi possível abrir este arquivo. Se for PDF ou AI, salve com compatibilidade PDF.')
  }
}
