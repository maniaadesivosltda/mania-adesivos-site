import { opcoesArte } from '../dados/catalogo.js'

/** Taxa da origem da arte, cobrada uma vez por item (ex.: arte feita no editor do site). */
export const taxaArte = (nomeArte) => opcoesArte.find((o) => o.nome === nomeArte)?.taxa ?? 0

/** Total de um item do carrinho: preço × quantidade + taxa da arte. null = a combinar (tamanho personalizado). */
export const totalItem = (item) => (item.precoUnitario == null ? null
  : Math.round((item.precoUnitario * item.quantidade + (item.taxaArte ?? 0)) * 100) / 100)

/** Preço unitário = preço base × fator do tamanho × fator do acabamento, arredondado em centavos. */
export function precoUnitario(produto, indiceTamanho, indiceAcabamento) {
  const tamanho = produto.tamanhos[indiceTamanho]
  const acabamento = produto.acabamentos[indiceAcabamento]
  if (!tamanho || !acabamento) throw new Error('Opção de produto inválida')
  return Math.round(produto.precoBase * tamanho.fator * acabamento.fator * 100) / 100
}

export const QUANTIDADE_MAXIMA = 100

/** Converte a quantidade digitada num inteiro entre 1 e QUANTIDADE_MAXIMA. */
export function quantidadeValida(valor) {
  const n = Math.floor(Number(valor))
  if (!Number.isFinite(n) || n < 1) return 1
  return Math.min(n, QUANTIDADE_MAXIMA)
}
