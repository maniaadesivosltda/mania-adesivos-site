// Validação dos arquivos de arte escolhidos pelo cliente.
// O arquivo ainda não é enviado pelo site: o cliente anexa na conversa do WhatsApp (ver docs/DECISIONS.md).

/** Devolve a mensagem de erro, ou null se o arquivo for aceito. */
export function validarArquivoArte(arquivo, { tamanhoMaximoMB, tipos }) {
  if (!arquivo) return null
  if (arquivo.size > tamanhoMaximoMB * 1024 * 1024) return `O arquivo passa de ${tamanhoMaximoMB} MB.`
  if (arquivo.type && !tipos.includes(arquivo.type)) return 'Formato não aceito. Envie PDF, SVG, PNG, JPG ou WEBP.'
  return null
}
