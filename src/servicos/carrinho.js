// Estado do carrinho, salvo no navegador (localStorage).
// O preço é sempre recalculado a partir do catálogo: o valor guardado no navegador não é confiável.
import { precoUnitario, quantidadeValida, taxaArte, totalItem } from './precos.js'
import { lerTamanhoLivre, nomeTamanhoLivre, tamanhoLivreValido } from './tamanho-livre.js'

// Arquivo já enviado ao armazenamento (ex.: PDF do editor): entrada/<uuid>/<nome>.
const CAMINHO_VALIDO = /^entrada\/[0-9a-f-]{36}\/[^/]{1,120}$/
// Miniatura da arte do editor, para mostrar no carrinho.
const PREVIA_VALIDA = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/
const PREVIA_MAXIMA = 80_000

const mesmoItem = (a, b) =>
  a.produtoId === b.produtoId && a.tamanho === b.tamanho && a.acabamento === b.acabamento &&
  a.arte === b.arte && a.arquivo === b.arquivo && a.caminho === b.caminho

/**
 * @param {object} opcoes
 * @param {(id: string) => object | undefined} opcoes.buscarProduto
 * @param {Storage} [opcoes.armazenamento]
 * @param {string} opcoes.chave
 */
export function criarCarrinho({ buscarProduto, armazenamento, chave }) {
  let itens = []
  const ouvintes = new Set()

  // Reconstrói um item a partir do catálogo; devolve null se o produto ou as opções não existirem mais.
  function normalizar(bruto) {
    const produto = buscarProduto(bruto?.produtoId)
    if (!produto) return null
    const iTamanho = produto.tamanhos.findIndex((t) => t.nome === bruto.tamanho)
    const iAcabamento = produto.acabamentos.findIndex((a) => a.nome === bruto.acabamento)
    const livre = iTamanho < 0 && tamanhoLivreValido(produto, bruto.tamanho)
    if ((iTamanho < 0 && !livre) || iAcabamento < 0) return null
    const medidas = livre ? lerTamanhoLivre(bruto.tamanho) : null
    const previa = String(bruto.previa ?? '')
    return {
      produtoId: produto.id,
      tamanho: livre ? nomeTamanhoLivre(medidas.largura, medidas.altura) : produto.tamanhos[iTamanho].nome,
      acabamento: produto.acabamentos[iAcabamento].nome,
      arte: String(bruto.arte ?? ''),
      arquivo: String(bruto.arquivo ?? ''),
      caminho: CAMINHO_VALIDO.test(bruto.caminho ?? '') ? bruto.caminho : '',
      precoUnitario: livre ? null : precoUnitario(produto, iTamanho, iAcabamento),
      previa: previa.length <= PREVIA_MAXIMA && PREVIA_VALIDA.test(previa) ? previa : '',
      taxaArte: taxaArte(bruto.arte),
      quantidade: quantidadeValida(bruto.quantidade),
    }
  }

  function carregar() {
    try {
      const salvo = JSON.parse(armazenamento?.getItem(chave) ?? '[]')
      itens = Array.isArray(salvo) ? salvo.map(normalizar).filter(Boolean) : []
    } catch {
      itens = []
    }
  }

  function salvar() {
    try {
      armazenamento?.setItem(chave, JSON.stringify(itens))
    } catch {
      // Sem armazenamento (modo privado, cota cheia): o carrinho segue só na memória.
    }
    ouvintes.forEach((fn) => fn(itens))
  }

  carregar()

  return {
    itens: () => itens.slice(),
    totalItens: () => itens.reduce((n, i) => n + i.quantidade, 0),
    /** Soma dos itens com preço (os "a combinar" ficam de fora). */
    subtotal: () => Math.round(itens.reduce((s, i) => s + (totalItem(i) ?? 0), 0) * 100) / 100,
    temItemACombinar: () => itens.some((i) => totalItem(i) == null),

    adicionar(bruto) {
      const novo = normalizar(bruto)
      if (!novo) throw new Error('Produto inválido')
      const existente = itens.find((i) => mesmoItem(i, novo))
      if (existente) existente.quantidade = quantidadeValida(existente.quantidade + novo.quantidade)
      else itens.push(novo)
      salvar()
    },

    alterarQuantidade(indice, delta) {
      const item = itens[indice]
      if (!item) return
      item.quantidade = quantidadeValida(item.quantidade + delta)
      salvar()
    },

    remover(indice) {
      itens.splice(indice, 1)
      salvar()
    },

    limpar() {
      itens = []
      salvar()
    },

    aoMudar(fn) {
      ouvintes.add(fn)
      return () => ouvintes.delete(fn)
    },
  }
}
