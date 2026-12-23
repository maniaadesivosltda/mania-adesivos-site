// Conferência para impressão: avisa o que pode sair ruim (imagem com pouca resolução, texto muito pequeno,
// traço fino demais, algo encostando no corte). A regra é pura (testável); o adaptador lê os objetos do Fabric.
import { SANGRIA_MM, MARGEM_SEGURANCA_MM } from './medidas.js'

export const LIMITES_IMPRESSAO = { dpiMinimo: 150, fontePtMinima: 6, tracoMmMinimo: 0.25 }
const MM_POR_PT = 25.4 / 72
const TOLERANCIA_MM = 0.05

/**
 * @param {{nome:string, tipo:'imagem'|'texto'|'forma', caixa:{x:number,y:number,l:number,a:number}, dpi?:number, fontePt?:number, tracoMm?:number}[]} itens
 *   caixa em mm, com zero na linha de corte
 * @returns {{indice:number, nivel:'erro'|'aviso', texto:string}[]}
 */
export function problemasDaArte(itens, { larguraMm, alturaMm }, limites = LIMITES_IMPRESSAO) {
  const lista = []
  const m = MARGEM_SEGURANCA_MM
  itens.forEach((item, indice) => {
    const { x, y, l, a } = item.caixa
    const add = (nivel, texto) => lista.push({ indice, nivel, texto: `${item.nome}: ${texto}` })
    if (x + l <= 0 || y + a <= 0 || x >= larguraMm || y >= alturaMm) return add('aviso', 'está fora da arte e não vai aparecer.')
    // Fundo que passa do corte em todos os lados está certo (é a sangria). Problema é ficar entre o corte e a margem.
    const lados = [
      x < m - TOLERANCIA_MM && x > -SANGRIA_MM + TOLERANCIA_MM,
      y < m - TOLERANCIA_MM && y > -SANGRIA_MM + TOLERANCIA_MM,
      x + l > larguraMm - m + TOLERANCIA_MM && x + l < larguraMm + SANGRIA_MM - TOLERANCIA_MM,
      y + a > alturaMm - m + TOLERANCIA_MM && y + a < alturaMm + SANGRIA_MM - TOLERANCIA_MM,
    ]
    const passaDaMargem = item.tipo === 'texto'
      ? x < m - TOLERANCIA_MM || y < m - TOLERANCIA_MM || x + l > larguraMm - m + TOLERANCIA_MM || y + a > alturaMm - m + TOLERANCIA_MM
      : lados.some(Boolean)
    if (passaDaMargem) add('aviso', 'passa da margem de segurança e pode ser cortado.')
    if (item.tipo === 'imagem' && item.dpi < limites.dpiMinimo) {
      add(item.dpi < limites.dpiMinimo / 2 ? 'erro' : 'aviso', `resolução baixa (${Math.round(item.dpi)} DPI). Use uma imagem maior ou diminua o tamanho dela.`)
    }
    if (item.tipo === 'texto' && item.fontePt < limites.fontePtMinima) add('aviso', `texto muito pequeno (${item.fontePt.toFixed(1)} pt). O mínimo legível é ${limites.fontePtMinima} pt.`)
    if (item.tracoMm > 0 && item.tracoMm < limites.tracoMmMinimo) add('aviso', `contorno muito fino (${item.tracoMm.toFixed(2)} mm) pode sumir na impressão.`)
  })
  return lista
}

/** Objetos da arte (com os de dentro de grupos) → itens da conferência. Cada item guarda o objeto de topo para selecionar. */
export function itensDaTela(canvas, area) {
  const u = area.unidadesPorMm
  const itens = []
  const visitar = (o, topo) => {
    if (!o.visible || o.papel === 'guia' || o.papel === 'fundo' || o.papel === 'rascunho' || o.corte) return
    if (o.isType?.('group') && !o.clipPath) return o.getObjects().forEach((f) => visitar(f, topo))
    const r = o.getBoundingRect()
    const escala = o.getObjectScaling()
    const maiorEscala = Math.max(Math.abs(escala.x), Math.abs(escala.y))
    const ehTexto = typeof o.text === 'string'
    const ehImagem = o.isType?.('image')
    const temTraco = o.stroke && o.strokeWidth > 0 && !ehImagem
    itens.push({
      objeto: topo,
      nome: topo.nome || (ehTexto ? 'Texto' : ehImagem ? 'Imagem' : 'Forma'),
      tipo: ehTexto ? 'texto' : ehImagem ? 'imagem' : 'forma',
      caixa: { x: r.left / u - SANGRIA_MM, y: r.top / u - SANGRIA_MM, l: r.width / u, a: r.height / u },
      dpi: ehImagem ? (u * 25.4) / maiorEscala : undefined,
      fontePt: ehTexto ? (o.fontSize * Math.min(Math.abs(escala.x), Math.abs(escala.y))) / u / MM_POR_PT : undefined,
      tracoMm: temTraco ? (o.strokeWidth * (o.strokeUniform ? 1 : maiorEscala)) / u : 0,
    })
  }
  canvas.getObjects().forEach((o) => visitar(o, o))
  return itens
}

/** Conferência na barra de status e no painel Pedido. Chamar agendar() a cada mudança da arte. */
export function criarConferencia({ tela, status, relatorio, aoAbrir, icone }) {
  let itens = []
  let problemas = []
  let temporizador
  const escapar = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

  function conferir() {
    if (!tela.temConteudo()) { problemas = []; status.innerHTML = ''; relatorio.innerHTML = ''; return }
    itens = itensDaTela(tela.canvas, tela.area())
    problemas = problemasDaArte(itens, tela.area())
    const erros = problemas.filter((p) => p.nivel === 'erro').length
    status.innerHTML = problemas.length
      ? `<button type="button" class="status-conferencia ${erros ? 'erro' : 'aviso'}">${icone('triangle-alert', 'icone icone-p')}${problemas.length} ${problemas.length === 1 ? 'aviso' : 'avisos'} de impressão</button>`
      : `<span class="status-conferencia ok">${icone('circle-check', 'icone icone-p')}Pronta para impressão</span>`
    relatorio.innerHTML = problemas.length
      ? `<p class="titulo-conferencia">Conferência para impressão</p><ul class="lista-conferencia">${problemas.map((p, i) => `
          <li class="${p.nivel}"><button type="button" data-problema="${i}">${icone('triangle-alert', 'icone icone-p')}<span>${escapar(p.texto)}</span></button></li>`).join('')}</ul>`
      : ''
  }
  const agendar = () => { clearTimeout(temporizador); temporizador = setTimeout(conferir, 300) }
  status.addEventListener('click', (e) => { if (e.target.closest('button')) aoAbrir() })
  relatorio.addEventListener('click', (e) => {
    const b = e.target.closest('[data-problema]')
    const alvo = b && itens[problemas[b.dataset.problema].indice]?.objeto
    if (alvo?.selectable !== false && alvo) { tela.canvas.setActiveObject(alvo); tela.canvas.requestRenderAll() }
  })

  return {
    conferir,
    agendar,
    /** Lista atual (recalcula na hora, para usar antes de pedir). */
    problemas: () => { conferir(); return problemas },
  }
}
