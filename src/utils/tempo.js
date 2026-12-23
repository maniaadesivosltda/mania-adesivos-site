// Limite de tempo para promessas (ex.: banco que não responde): rejeita depois de `ms`.
export function comLimite(promessa, ms, mensagem = 'Tempo esgotado') {
  let temporizador
  const limite = new Promise((_, rejeitar) => { temporizador = setTimeout(() => rejeitar(new Error(mensagem)), ms) })
  return Promise.race([promessa, limite]).finally(() => clearTimeout(temporizador))
}
