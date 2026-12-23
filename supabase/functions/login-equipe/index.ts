// Login com a senha do administrador numa conta da equipe.
//
// Cada funcionário (atendimento ou produção) entra com a própria senha pelo login normal. Quando o
// e-mail + senha não batem ali, o site tenta aqui: se a senha for a "senha do administrador" daquela
// conta (definida no painel → Equipe), a função abre a sessão do funcionário e devolve só os tokens.
// O navegador chama supabase.auth.setSession(tokens). A senha própria do funcionário não muda.
//
// Proteções:
//   * a senha do administrador fica só como hash no banco (conferir_senha_admin, pgcrypto)
//   * só vale para contas ativas de atendimento ou produção (nunca cliente ou administrador)
//   * mesma mensagem para tudo que dá errado; 5 erros seguidos bloqueiam o e-mail por 15 minutos
//   * cada entrada fica no registro de acessos e o funcionário recebe um aviso no sininho
import { createClient } from 'npm:@supabase/supabase-js@2'

const MAXIMO_FALHAS = 5
const MINUTOS_BLOQUEIO = 15
const ERRO_GENERICO = 'E-mail ou senha incorretos.'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const responder = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const url = Deno.env.get('SUPABASE_URL')!
const sessaoDesligada = { auth: { persistSession: false, autoRefreshToken: false } }
const servico = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, sessaoDesligada)

async function registrarFalha(email: string, atual: { falhas: number } | null) {
  const falhas = (atual?.falhas ?? 0) + 1
  const bloquear = falhas >= MAXIMO_FALHAS
  await servico.from('tentativas_login_equipe').upsert({
    email,
    falhas: bloquear ? 0 : falhas,
    bloqueado_ate: bloquear ? new Date(Date.now() + MINUTOS_BLOQUEIO * 60_000).toISOString() : null,
    atualizado_em: new Date().toISOString(),
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return responder({ error: 'Método não permitido.' }, 405)

  let corpo: { email?: string; senha?: string }
  try {
    corpo = await req.json()
  } catch {
    return responder({ error: 'Requisição inválida.' }, 400)
  }
  const email = String(corpo.email ?? '').trim().toLowerCase()
  const senha = String(corpo.senha ?? '')
  if (!email || email.length > 254 || !senha || senha.length > 72) return responder({ error: ERRO_GENERICO }, 401)

  const { data: tentativa } = await servico
    .from('tentativas_login_equipe').select('falhas, bloqueado_ate').eq('email', email).maybeSingle()
  if (tentativa?.bloqueado_ate && new Date(tentativa.bloqueado_ate) > new Date()) {
    const minutos = Math.ceil((new Date(tentativa.bloqueado_ate).getTime() - Date.now()) / 60_000)
    return responder({ error: `Muitas tentativas. Tente de novo em ${minutos} min.` }, 429)
  }

  const { data: perfilId } = await servico.rpc('conferir_senha_admin', { email, senha })
  if (!perfilId) {
    await registrarFalha(email, tentativa)
    return responder({ error: ERRO_GENERICO }, 401)
  }

  // Abre a sessão do funcionário sem a senha dele: link de acesso gerado e usado aqui mesmo (nenhum e-mail sai).
  await servico.auth.admin.updateUserById(perfilId, { email_confirm: true })
  const { data: link, error: erroLink } = await servico.auth.admin.generateLink({ type: 'magiclink', email })
  const publico = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, sessaoDesligada)
  const { data, error } = erroLink
    ? { data: null, error: erroLink }
    : await publico.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: 'magiclink' })
  if (error || !data?.session) return responder({ error: 'Não foi possível entrar agora. Tente de novo.' }, 502)

  await servico.from('tentativas_login_equipe').delete().eq('email', email)
  const [{ data: ficha }, { data: senhaAdmin }] = await Promise.all([
    servico.from('funcionarios').select('id').eq('perfil_id', perfilId).maybeSingle(),
    servico.from('senhas_admin_equipe').select('definida_por').eq('perfil_id', perfilId).maybeSingle(),
  ])
  await Promise.all([
    servico.from('registro_acessos_equipe').insert({
      feito_por: senhaAdmin?.definida_por ?? null, funcionario_id: ficha?.id ?? null, email, acao: 'entrada_admin',
    }),
    servico.from('notificacoes').insert({
      perfil_id: perfilId, tipo: 'aviso', titulo: 'O administrador entrou na sua conta',
      texto: 'Ele usou a senha de acesso do administrador. Sua senha continua a mesma.', link: 'configuracoes',
    }),
  ])
  return responder({ access_token: data.session.access_token, refresh_token: data.session.refresh_token })
})
