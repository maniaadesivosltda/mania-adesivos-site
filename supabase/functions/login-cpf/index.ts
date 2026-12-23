// Login com CPF e senha.
//
// O Supabase Auth só faz login por e-mail. Esta função recebe { cpf, senha }, acha o e-mail da conta
// pelo CPF (sem devolvê-lo ao navegador), faz o login por e-mail e devolve só os tokens da sessão.
// O navegador chama supabase.auth.setSession(tokens).
//
// Proteções:
//   * mesma mensagem para "CPF não existe" e "senha errada" (não revela quem tem conta)
//   * depois de 5 erros seguidos, o CPF fica bloqueado por 15 minutos
import { createClient } from 'npm:@supabase/supabase-js@2'

const MAXIMO_FALHAS = 5
const MINUTOS_BLOQUEIO = 15
const ERRO_GENERICO = 'CPF ou senha incorretos.'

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

async function registrarFalha(cpf: string, atual: { falhas: number } | null) {
  const falhas = (atual?.falhas ?? 0) + 1
  const bloquear = falhas >= MAXIMO_FALHAS
  await servico.from('tentativas_login_cpf').upsert({
    cpf,
    falhas: bloquear ? 0 : falhas,
    bloqueado_ate: bloquear ? new Date(Date.now() + MINUTOS_BLOQUEIO * 60_000).toISOString() : null,
    atualizado_em: new Date().toISOString(),
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return responder({ error: 'Método não permitido.' }, 405)

  let corpo: { cpf?: string; senha?: string }
  try {
    corpo = await req.json()
  } catch {
    return responder({ error: 'Requisição inválida.' }, 400)
  }
  const cpf = String(corpo.cpf ?? '').replace(/\D/g, '')
  const senha = String(corpo.senha ?? '')
  if (cpf.length !== 11 || !senha) return responder({ error: ERRO_GENERICO }, 401)

  const { data: tentativa } = await servico
    .from('tentativas_login_cpf').select('falhas, bloqueado_ate').eq('cpf', cpf).maybeSingle()
  if (tentativa?.bloqueado_ate && new Date(tentativa.bloqueado_ate) > new Date()) {
    const minutos = Math.ceil((new Date(tentativa.bloqueado_ate).getTime() - Date.now()) / 60_000)
    return responder({ error: `Muitas tentativas. Tente de novo em ${minutos} min ou entre com o e-mail.` }, 429)
  }

  const { data: perfil } = await servico.from('perfis').select('email, ativo').eq('cpf', cpf).maybeSingle()
  if (!perfil || !perfil.ativo) {
    await registrarFalha(cpf, tentativa)
    return responder({ error: ERRO_GENERICO }, 401)
  }

  const publico = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, sessaoDesligada)
  const { data, error } = await publico.auth.signInWithPassword({ email: perfil.email, password: senha })
  if (error || !data.session) {
    if (error?.code === 'email_not_confirmed') {
      return responder({ error: 'Confirme seu e-mail antes de entrar (veja a caixa de entrada).' }, 403)
    }
    await registrarFalha(cpf, tentativa)
    return responder({ error: ERRO_GENERICO }, 401)
  }

  await servico.from('tentativas_login_cpf').delete().eq('cpf', cpf)
  return responder({ access_token: data.session.access_token, refresh_token: data.session.refresh_token })
})
