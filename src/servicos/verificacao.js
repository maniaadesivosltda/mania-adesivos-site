// Confirmação do e-mail por código: intervalo entre reenvios e limite de tentativas. Sem DOM.
// O banco também limita: auth.email.max_frequency (30 s) e auth.rate_limit.token_verifications.

export const REENVIO_SEGUNDOS = 30
export const LIMITE_TENTATIVAS = 5
export const TAMANHO_CODIGO = 6

/** Só os dígitos, até o tamanho do código. */
export const limparCodigo = (texto) => String(texto ?? '').replace(/\D/g, '').slice(0, TAMANHO_CODIGO)
export const codigoCompleto = (texto) => limparCodigo(texto).length === TAMANHO_CODIGO

/** Segundos que faltam para poder reenviar (0 = já pode). */
export function segundosParaReenviar(enviadoEm, agora = Date.now(), intervalo = REENVIO_SEGUNDOS) {
  if (!enviadoEm) return 0
  return Math.max(0, Math.ceil((enviadoEm + intervalo * 1000 - agora) / 1000))
}

export const tentativasRestantes = (erros) => Math.max(0, LIMITE_TENTATIVAS - (erros ?? 0))

// Estado por e-mail na aba (sobrevive a recarregar a página): { enviadoEm, erros }.
const chave = (email) => `mania-verificacao:${email}`
export function lerVerificacao(email) {
  try { return JSON.parse(sessionStorage.getItem(chave(email))) ?? { enviadoEm: 0, erros: 0 } } catch { return { enviadoEm: 0, erros: 0 } }
}
export function salvarVerificacao(email, estado) {
  try { sessionStorage.setItem(chave(email), JSON.stringify(estado)) } catch { /* sem armazenamento: vale só nesta tela */ }
}
export function esquecerVerificacao(email) {
  try { sessionStorage.removeItem(chave(email)) } catch { /* nada a limpar */ }
}
