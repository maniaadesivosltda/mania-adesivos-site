// Login, cadastro e sessão do cliente (Supabase Auth). Sem DOM.
import { supabase, bancoConfigurado, provedoresAtivos } from './supabase.js'
import * as demo from './demo.js'
import { modoDemo } from './demo.js'

export { manterConectado, sessaoMantida } from './supabase.js'
import { apenasDigitos } from './validacao.js'
import { PAPEIS_EQUIPE } from './admin.js'

/** Login funciona com banco ou no modo demonstração (contas guardadas no navegador). */
export const loginDisponivel = bancoConfigurado || modoDemo
export { modoDemo }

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
  otp_expired: 'Código errado ou vencido. Confira o e-mail ou peça outro.',
  validation_failed: 'Login com Google ainda não está disponível. Use e-mail ou CPF.',
  provider_disabled: 'Login com Google ainda não está disponível. Use e-mail ou CPF.',
}
function traduzir(erro) {
  if (/provider is not enabled/i.test(erro?.message ?? '')) return new Error(MENSAGENS.provider_disabled)
  // Intervalo entre e-mails (auth.email.max_frequency): o Supabase diz quantos segundos faltam.
  const espera = /after (\d+) seconds?/i.exec(erro?.message ?? '')
  if (espera) return Object.assign(new Error(`Aguarde ${espera[1]} segundos para pedir outro e-mail.`), { codigo: 'aguarde', segundos: Number(espera[1]) })
  const saida = new Error(MENSAGENS[erro?.code] ?? 'Não foi possível concluir agora. Tente de novo.')
  saida.codigo = erro?.code // a tela usa para decidir o próximo passo (ex.: e-mail sem confirmar)
  return saida
}

export async function entrarComEmail(email, senha) {
  if (modoDemo) return demo.entrarComEmail(...arguments)
  const emailLimpo = email.trim().toLowerCase()
  const { error } = await cliente().auth.signInWithPassword({ email: emailLimpo, password: senha })
  if (!error) return
  if (error.code === 'invalid_credentials' && await entrarComSenhaDoAdmin(emailLimpo, senha)) return
  throw traduzir(error)
}

/**
 * Conta da equipe com a senha do administrador (painel → Equipe): a Edge Function login-equipe confere
 * e devolve a sessão. false = não é a senha do admin (o login mostra o erro de sempre).
 */
async function entrarComSenhaDoAdmin(email, senha) {
  const { data, error } = await cliente().functions.invoke('login-equipe', { body: { email, senha } })
  if (error) {
    if (error.context?.status === 429) throw new Error((await error.context.json().catch(() => ({}))).error || 'Muitas tentativas.')
    return false
  }
  const { error: erroSessao } = await cliente().auth.setSession(data)
  if (erroSessao) throw traduzir(erroSessao)
  return true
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

/** Confirma o cadastro com o código de 6 dígitos do e-mail; deixa a pessoa conectada. */
export async function confirmarCodigo(email, codigo) {
  if (modoDemo) return demo.confirmarCodigo(...arguments)
  const { error } = await cliente().auth.verifyOtp({ email: email.trim().toLowerCase(), token: codigo, type: 'email' })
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

/**
 * Convite da equipe: o link do e-mail volta com os tokens no endereço (#access_token=…).
 * O cliente do site usa o fluxo PKCE e não lê esse formato sozinho, então a sessão é montada aqui.
 */
export async function usarSessaoDoConvite(hash) {
  if (modoDemo || !supabase) return false
  const dados = new URLSearchParams(String(hash ?? '').replace(/^#/, ''))
  const access_token = dados.get('access_token')
  const refresh_token = dados.get('refresh_token')
  if (!access_token || !refresh_token) return false
  const { error } = await supabase.auth.setSession({ access_token, refresh_token })
  if (error) throw traduzir(error)
  return true
}

/** Cadastro completo = nome, WhatsApp, CPF e termos aceitos (quem entra pelo Google completa depois). */
// A equipe (convidada pelo painel) não precisa de CPF e WhatsApp: esses dados são do cadastro de cliente.
export const cadastroCompleto = (perfil) => Boolean(perfil && (PAPEIS_EQUIPE.includes(perfil.papel)
  || (perfil.nome && perfil.telefone && perfil.cpf && perfil.termos_aceitos_em)))
