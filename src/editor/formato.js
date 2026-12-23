// Painel "Formato": produto (cartões com foto, mais "Outro produto"), material e tamanho
// (tamanhos do painel admin ou "Personalizado" dentro dos limites do produto).
// "Outro produto" não tem preço: a arte vira pedido de orçamento.
import { escaparHtml } from '../utils/html.js'
import { icone } from '../componentes/icones.js'
import { nomeTamanhoLivre, lerTamanhoLivre } from '../servicos/tamanho-livre.js'
import { medidasDoTamanho, medidaLivre, LIMITES_OUTRO } from './medidas.js'

export const OUTRO = 'outro'
const BASE = import.meta.env.BASE_URL
const PERSONALIZADO = 'livre'

const cm = (n) => String(n).replace('.', ',')

/**
 * @param {object} p
 * @param {object[]} p.produtos produtos do editor
 * @param {(estado: object, tamanhoMudou: boolean) => void} p.aoMudar
 */
export function criarFormato({ produtos, aoMudar }) {
  const $ = (id) => document.getElementById(id)
  const estado = { produtoId: produtos[0]?.id ?? OUTRO, tamanho: 0, acabamento: 0, livre: null, outroProduto: '' }

  const produto = () => produtos.find((p) => p.id === estado.produtoId) ?? null
  const ehOutro = () => estado.produtoId === OUTRO
  const tamanhosMedidos = (p) => p.tamanhos.map((t, i) => ({ ...t, i })).filter((t) => medidasDoTamanho(t.nome))
  const limites = () => (ehOutro() ? LIMITES_OUTRO : produto()?.tamanhoLivre)

  $('produtosArte').innerHTML = produtos.map((p) => `
    <button type="button" class="cartao-produto" data-produto="${escaparHtml(p.id)}" aria-pressed="false">
      <img src="${BASE}${escaparHtml(p.imagem)}" alt="" loading="lazy" width="56" height="56"><span>${escaparHtml(p.nome)}</span></button>`).join('') + `
    <button type="button" class="cartao-produto" data-produto="${OUTRO}" aria-pressed="false">
      <span class="icone-outro">${icone('o-outro')}</span><span>Outro produto</span></button>`

  function desenharOpcoes() {
    const p = produto()
    $('campoOutroProduto').classList.toggle('oculto', !ehOutro())
    $('grupoMaterial').classList.toggle('oculto', ehOutro())
    if (p) {
      $('materiaisArte').innerHTML = p.acabamentos.map((a, i) =>
        `<button type="button" class="chip-opcao" data-acabamento="${i}" aria-pressed="${i === estado.acabamento}">${escaparHtml(a.nome)}</button>`).join('')
    }
    const prontos = p ? tamanhosMedidos(p) : []
    const temLivre = Boolean(limites())
    $('tamanhosArte').innerHTML = prontos.map((t) =>
      `<button type="button" class="chip-opcao" data-tamanho="${t.i}" aria-pressed="${!estado.livre && t.i === estado.tamanho}">${escaparHtml(t.nome)}</button>`).join('') +
      (temLivre && prontos.length ? `<button type="button" class="chip-opcao" data-tamanho="${PERSONALIZADO}" aria-pressed="${Boolean(estado.livre)}">${icone('ruler', 'icone icone-p')}Personalizado</button>` : '')
    const mostrarLivre = Boolean(estado.livre) || (temLivre && !prontos.length)
    $('campoTamanhoLivre').classList.toggle('oculto', !mostrarLivre)
    const l = limites()
    $('dicaTamanhoLivre').textContent = mostrarLivre && l ? `De ${cm(l.minimo)} a ${cm(l.maximo)} cm em cada lado.${ehOutro() || estado.livre ? ' Preço a combinar com a equipe.' : ''}` : ''
    if (mostrarLivre && estado.livre) {
      if (document.activeElement !== $('larguraLivre')) $('larguraLivre').value = cm(estado.livre.largura)
      if (document.activeElement !== $('alturaLivre')) $('alturaLivre').value = cm(estado.livre.altura)
    }
    document.querySelectorAll('[data-produto]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.produto === estado.produtoId)))
  }

  /** Medida padrão do campo personalizado: o primeiro tamanho pronto ou 10 × 10 cm dentro dos limites. */
  function livrePadrao() {
    const p = produto()
    const pronto = p && tamanhosMedidos(p)[0]
    const l = limites()
    const ajustar = (v) => Math.min(l.maximo, Math.max(l.minimo, v))
    if (pronto) { const m = medidasDoTamanho(pronto.nome); return { largura: ajustar(m.larguraMm / 10), altura: ajustar(m.alturaMm / 10) } }
    return { largura: ajustar(10), altura: ajustar(10) }
  }

  function escolherProduto(id) {
    estado.produtoId = id
    estado.acabamento = 0
    const p = produto()
    const prontos = p ? tamanhosMedidos(p) : []
    estado.tamanho = prontos[0]?.i ?? 0
    estado.livre = prontos.length ? null : livrePadrao()
    desenharOpcoes()
    aoMudar(estado, true)
  }

  $('produtosArte').addEventListener('click', (e) => {
    const b = e.target.closest('[data-produto]')
    if (b && b.dataset.produto !== estado.produtoId) escolherProduto(b.dataset.produto)
  })
  $('materiaisArte').addEventListener('click', (e) => {
    const b = e.target.closest('[data-acabamento]')
    if (!b) return
    estado.acabamento = Number(b.dataset.acabamento)
    desenharOpcoes()
    aoMudar(estado, false)
  })
  $('tamanhosArte').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tamanho]')
    if (!b) return
    if (b.dataset.tamanho === PERSONALIZADO) {
      if (!estado.livre) estado.livre = livrePadrao()
    } else {
      estado.livre = null
      estado.tamanho = Number(b.dataset.tamanho)
    }
    desenharOpcoes()
    aoMudar(estado, true)
    if (estado.livre) $('larguraLivre').focus()
  })
  for (const campo of [$('larguraLivre'), $('alturaLivre')]) {
    campo.addEventListener('change', () => {
      const l = limites()
      const largura = medidaLivre($('larguraLivre').value, l)
      const altura = medidaLivre($('alturaLivre').value, l)
      campo.setAttribute('aria-invalid', String((campo === $('larguraLivre') ? largura : altura) == null))
      if (largura == null || altura == null) return
      estado.livre = { largura, altura }
      desenharOpcoes()
      aoMudar(estado, true)
    })
    campo.addEventListener('keydown', (e) => { if (e.key === 'Enter') campo.dispatchEvent(new Event('change')) })
  }
  $('outroProduto').addEventListener('input', (e) => { estado.outroProduto = e.target.value.slice(0, 50); aoMudar(estado, false) })

  return {
    estado,
    produto,
    ehOutro,
    /** Nome do tamanho: o do painel ou "Personalizado: L × A cm". */
    nomeTamanho: () => (estado.livre ? nomeTamanhoLivre(estado.livre.largura, estado.livre.altura) : produto()?.tamanhos[estado.tamanho]?.nome ?? ''),
    nomeAcabamento: () => produto()?.acabamentos[estado.acabamento]?.nome ?? '',
    medidas: () => (estado.livre
      ? { larguraMm: estado.livre.largura * 10, alturaMm: estado.livre.altura * 10 }
      : medidasDoTamanho(produto().tamanhos[estado.tamanho].nome)),
    /** Preço a combinar? (outro produto ou tamanho personalizado) */
    aCombinar: () => ehOutro() || Boolean(estado.livre),
    /** Restaura um formato salvo (rascunho, arte da conta ou link do catálogo). */
    restaurar({ produtoId, tamanho, acabamento, outroProduto } = {}) {
      if (produtoId === OUTRO || (produtoId == null && lerTamanhoLivre(tamanho) && outroProduto != null)) {
        estado.produtoId = OUTRO
      } else if (produtos.some((p) => p.id === produtoId)) {
        estado.produtoId = produtoId
      }
      const p = produto()
      estado.acabamento = Math.max(0, p?.acabamentos.findIndex((a) => a.nome === acabamento) ?? 0)
      const livre = lerTamanhoLivre(tamanho)
      const indice = p ? p.tamanhos.findIndex((t) => t.nome === tamanho && medidasDoTamanho(t.nome)) : -1
      const prontos = p ? tamanhosMedidos(p) : []
      if (indice >= 0) { estado.tamanho = indice; estado.livre = null } else if (livre && limites()) {
        estado.livre = livre
      } else {
        estado.tamanho = prontos[0]?.i ?? 0
        estado.livre = prontos.length ? null : livrePadrao()
      }
      estado.outroProduto = outroProduto ?? ''
      $('outroProduto').value = estado.outroProduto
      desenharOpcoes()
    },
  }
}
