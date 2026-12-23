// Mensagens de erro para o cliente. Só repassa as mensagens de validação do banco (escritas por nós);
// erros técnicos viram um texto genérico, sem detalhes internos.
const MENSAGENS_CONHECIDAS = /^(Nome inválido|Telefone inválido|Informe o endereço de entrega|Forma de recebimento inválida|Quantidade inválida|Produto indisponível|Opção de produto inválida|Arquivo inválido|Descreva o que você precisa|Itens do pedido inválidos)$/

export function mensagemDeErro(erro, padrao) {
  const texto = String(erro?.message ?? '')
  return MENSAGENS_CONHECIDAS.test(texto) ? texto + '.' : padrao
}
