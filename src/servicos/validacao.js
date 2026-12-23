// Validação e formatação de dados de cadastro (CPF, telefone, e-mail, senha). Sem DOM.

export const apenasDigitos = (valor) => String(valor ?? '').replace(/\D/g, '')

/** Confere os dígitos verificadores (mesma regra de public.cpf_valido no banco). */
export function cpfValido(valor) {
  const cpf = apenasDigitos(valor)
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false
  const digito = (tamanho) => {
    let soma = 0
    for (let i = 0; i < tamanho; i++) soma += Number(cpf[i]) * (tamanho + 1 - i)
    const resto = (soma * 10) % 11
    return resto === 10 ? 0 : resto
  }
  return digito(9) === Number(cpf[9]) && digito(10) === Number(cpf[10])
}

export function formatarCpf(valor) {
  return apenasDigitos(valor).slice(0, 11)
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2')
}

/** Telefone guardado só com números e o 55 do Brasil; exibido como (31) 99999-9999. */
export function telefoneParaBanco(valor) {
  const d = apenasDigitos(valor).replace(/^55(?=\d{10,11}$)/, '')
  return d.length >= 10 && d.length <= 11 ? `55${d}` : ''
}

export function formatarTelefone(valor) {
  const d = apenasDigitos(valor).replace(/^55(?=\d{10,11}$)/, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  const corte = d.length === 11 ? 7 : 6
  return `(${d.slice(0, 2)}) ${d.slice(2, corte)}-${d.slice(corte)}`
}

export const emailValido = (valor) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(valor ?? '').trim())

/** Mesma exigência do Supabase Auth (config.jsonc): 8+ caracteres, com letras e números. */
export const senhaValida = (senha) => String(senha ?? '').length >= 8 && /[a-z]/i.test(senha) && /\d/.test(senha)

/** Força da senha de 0 a 4, para a barrinha do cadastro. */
export function forcaSenha(senha) {
  const s = String(senha ?? '')
  if (!s) return 0
  let pontos = 0
  if (s.length >= 8) pontos++
  if (s.length >= 12) pontos++
  if (/[a-z]/i.test(s) && /\d/.test(s)) pontos++
  if (/[^a-z\d]/i.test(s) || (/[a-z]/.test(s) && /[A-Z]/.test(s))) pontos++
  return pontos
}

/** Nome com pelo menos nome e sobrenome. */
export const nomeCompleto = (valor) => String(valor ?? '').trim().split(/\s+/).length >= 2

/** Caminho de volta seguro: só páginas do próprio site (evita redirecionar para outro domínio). */
export function caminhoDeVolta(valor, { origem, base = '/' }) {
  if (!valor) return base
  try {
    const url = new URL(valor, origem)
    if (url.origin !== origem || !url.pathname.startsWith(base) || url.pathname.startsWith(`${base}entrar`)) return base
    return url.pathname + url.search + url.hash
  } catch {
    return base
  }
}
