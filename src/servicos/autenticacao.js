// Login, cadastro e sessão do cliente (Supabase Auth). Sem DOM.
import { supabase, bancoConfigurado, provedoresAtivos } from './supabase.js'
import * as demo from './demo.js'
import { modoDemo } from './demo.js'

export { manterConectado, sessaoMantida } from './supabase.js'
import { apenasDigitos } from './validacao.js'

/** Login funciona com banco ou no modo demonstração (contas guardadas no navegador). */
export const loginDisponivel = bancoConfigurado || modoDemo
export { modoDemo }
export { CONTAS_DEMO } from './demo.js'

function cliente() {
  if (!supabase) throw new Error('Login indisponível no momento.')
  return supabase
}

// Mensagens do Supabase Auth em português. Códigos desconhecidos viram texto genérico.
const MENSAGENS = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_not_confirmed: 'Confirme seu e-mail antes de entrar (veja a caixa de entrada).',
  user_already_exists: 'Já existe uma conta com este e-mail. Tente entrar.',
  email_exists: 'Já existe uma conta com este e-mail. Tente entrar.',
  weak_password: 'Senha fraca: use pelo menos 8 caracteres, com letras e números.',
  over_email_send_rate_limit: 'Muitos e-mails enviados. Aguarde alguns minutos.',
  over_request_rate_limit: 'Muitas tentativas. Aguarde alguns minutos.',
  same_password: 'A nova senha precisa ser diferente da anterior.',
  validation_failed: 'Login com Google ainda não está disponível. Use e-mail ou CPF.',
  provider_disabled: 'Login com Google ainda não está disponível. Use e-mail ou CPF.',
}
function traduzir(erro) {
  if (/provider is not enabled/i.test(erro?.message ?? '')) return new Error(MENSAGENS.provider_disabled)
  return new Error(MENSAGENS[erro?.code] ?? 'Não foi possível concluir agora. Tente de novo.')
}

export async function entrarComEmail(email, senha) {
  if (modoDemo) return demo.entrarComEmail(...arguments)
  const { error } = await cliente().auth.signInWithPassword({ email: email.trim().toLowerCase(), password: senha })
  if (error) throw traduzir(error)
}

/** Login com CPF: a Edge Function login-cpf acha a conta e devolve a sessão. */
export async function entrarComCpf(cpf, senha) {
  if (modoDemo) return demo.entrarComCpf(...arguments)
  const { data, error } = await cliente().functions.invoke('login-cpf', { body: { cpf: apenasDigitos(cpf), senha } })
  if (error) {
    let mensagem = 'Não foi possível entrar com CPF agora.'
    try { mensagem = (await error.context.json()).error || mensagem } catch { /* resposta sem corpo */ }
    throw new Error(mensagem)
  }
  const { error: erroSessao } = await cliente().auth.setSession(data)
  if (erroSessao) throw traduzir(erroSessao)
}

/** Vai para o Google e volta para `retorno` (precisa estar nas URLs permitidas do Supabase). */
export async function entrarComGoogle(retorno) {
  if (modoDemo) return demo.entrarComGoogle(...arguments)
  // Sem o Google ligado no Supabase, o redirecionamento cairia numa página de erro crua: avisa antes.
  const provedores = await provedoresAtivos().catch(() => ({}))
  if (!provedores.google) throw new Error(MENSAGENS.provider_disabled)
  const { error } = await cliente().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: retorno, queryParams: { prompt: 'select_account' } },
  })
  if (error) throw traduzir(error)
}

/** Cadastro por e-mail. Os dados extras viram o perfil (trigger criar_perfil). */
export async function cadastrar({ nome, email, senha, telefone, cpf, aceitaNovidades }, retorno) {
  if (modoDemo) return demo.cadastrar(...arguments)
  const { data, error } = await cliente().auth.signUp({
    email: email.trim().toLowerCase(),
    password: senha,
    options: {
      emailRedirectTo: retorno,
      data: { nome, telefone, cpf: apenasDigitos(cpf), termos_aceitos_em: new Date().toISOString(), aceita_novidades: Boolean(aceitaNovidades) },
    },
  })
  if (error) throw traduzir(error)
  // Com confirmação ligada e e-mail já usado, o Supabase devolve um usuário sem identidades.
  if (data.user && data.user.identities?.length === 0) throw traduzir({ code: 'user_already_exists' })
  return { precisaConfirmar: !data.session }
}

export async function cpfEmUso(cpf) {
  if (modoDemo) return demo.cpfEmUso(...arguments)
  const { data, error } = await cliente().rpc('cpf_em_uso', { cpf: apenasDigitos(cpf) })
  if (error) return false // na dúvida, o banco recusa o CPF repetido depois
  return data
}

export async function reenviarConfirmacao(email, retorno) {
  if (modoDemo) return demo.reenviarConfirmacao(...arguments)
  const { error } = await cliente().auth.resend({ type: 'signup', email: email.trim().toLowerCase(), options: { emailRedirectTo: retorno } })
  if (error) throw traduzir(error)
}

export async function pedirNovaSenha(email, retorno) {
  if (modoDemo) return demo.pedirNovaSenha(...arguments)
  const { error } = await cliente().auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: retorno })
  if (error) throw traduzir(error)
}

export async function trocarSenha(senha) {
  if (modoDemo) return demo.trocarSenha(...arguments)
  const { error } = await cliente().auth.updateUser({ password: senha })
  if (error) throw traduzir(error)
}

export async function sair() {
  if (modoDemo) return demo.sair(...arguments)
  await cliente().auth.signOut()
}

export async function sessaoAtual() {
  if (modoDemo) return demo.sessaoAtual(...arguments)
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session
}

/**
 * Chama `callback(sessao, evento)` agora e a cada login/logout.
 * evento = 'PASSWORD_RECOVERY' quando a pessoa chega pelo link de redefinir senha.
 */
export function aoMudarSessao(callback) {
  if (modoDemo) return demo.aoMudarSessao(...arguments)
  if (!supabase) return () => {}
  // setTimeout: chamar o Supabase dentro deste evento pode travar o cliente.
  const { data } = supabase.auth.onAuthStateChange((evento, sessao) => setTimeout(() => callback(sessao, evento), 0))
  return () => data.subscription.unsubscribe()
}

/** Cadastro completo = nome, WhatsApp, CPF e termos aceitos (quem entra pelo Google completa depois). */
export const cadastroCompleto = (perfil) =>
  Boolean(perfil && perfil.nome && perfil.telefone && perfil.cpf && perfil.termos_aceitos_em)
