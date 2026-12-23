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
