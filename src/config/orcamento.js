// Formulário de orçamento: limites fixos. O que cada serviço pede (categorias, partes, tamanhos e
// quantidade) fica no banco (areas.orcamento), editável no painel; o padrão está em src/dados/orcamento.js.

export const SERVICO_OUTRO = 'outro'

/** Referência do orçamento: só imagem e PDF (mais seguro e fácil de pré-visualizar). */
export const arquivoReferencia = {
  tamanhoMaximoMB: 25,
  tipos: ['application/pdf', 'image/png', 'image/jpeg'],
  extensoes: '.pdf,.png,.jpg,.jpeg',
}

/** Limite do texto de medidas (igual ao do banco). */
export const MEDIDAS_MAX = 1500
