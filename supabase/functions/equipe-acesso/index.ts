// Acesso da equipe ao painel (só o administrador).
//
// POST { acao: 'convidar', funcionario, email, papel, retorno, mensagem? }
//   Liga o e-mail à ficha do funcionário. E-mail sem conta: o Supabase manda o convite
//   ("Você entrou para a equipe da Mania") e a pessoa cria a própria senha. Conta que já existe: só liga.
// POST { acao: 'reenviar', funcionario, retorno, mensagem? }
//   Manda o convite de novo para quem ainda não criou a senha.
// POST { acao: 'senha_admin', funcionario, senha }
//   Senha do administrador para a conta (atendimento ou produção): uma segunda senha, guardada só como
//   hash, para o admin entrar sem pedir a do funcionário. A senha própria da pessoa não muda.
//   Quem confere no login é a função login-equipe. A pessoa recebe um aviso e a ação fica registrada.
// POST { acao: 'trocar_email', funcionario, email, retorno }
//   Troca o e-mail da mesma conta (histórico, pedidos e senha do administrador continuam). Se a pessoa
//   ainda não criou a senha, o e-mail novo recebe o link para criar.
// POST { acao: 'remover', funcionario }
//   A conta volta a ser de cliente e sai da ficha.
//
// Proteções: confere eh_admin() com o login de quem chama; não mexe em contas de administrador
// (só na própria); tudo vai para registro_acessos_equipe.
import { createClient } from 'npm:@supabase/supabase-js@2'

const PAPEIS = ['atendimento', 'producao', 'admin']
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const responder = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const erro = (mensagem: string, status = 400) => responder({ error: mensagem }, status)

const url = Deno.env.get('SUPABASE_URL')!
const sessaoDesligada = { auth: { persistSession: false, autoRefreshToken: false } }
const servico = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, sessaoDesligada)

const emailValido = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254
const senhaValida = (senha: string) => senha.length >= 8 && senha.length <= 72 && /[a-z]/i.test(senha) && /\d/.test(senha)

const LIMITE_RECADO = 400

/**
 * Dados do convite personalizado (o modelo convite.html lê em .Data): nome, função, foto da ficha
 * (cópia JPG em img/email/equipe/), serviços que a pessoa cuida e o recado do administrador.
 * A foto sai do mesmo site de onde o convite foi enviado (o endereço de retorno, até /entrar/).
 */
async function dadosDoConvite(ficha: { id: string; nome: string; cargo: string; foto: string | null }, retorno: string, mensagem: string) {
  const site = /^https?:\/\//.test(retorno) && retorno.includes('/entrar/') ? retorno.slice(0, retorno.indexOf('entrar/')) : ''
  const arquivo = ficha.foto?.split('/').pop()?.replace(/\.\w+$/, '.jpg')
  const { data: areas } = await servico.from('areas').select('nome').eq('responsavel', ficha.id).eq('grupo', 'sob-medida').order('ordem').limit(4)
  return {
    nome: ficha.nome,
    cargo: ficha.cargo ?? '',
    foto: site && arquivo ? `${site}img/email/equipe/${arquivo}` : '',
    servicos: (areas ?? []).map((a) => a.nome).join(', '),
    // Texto puro: sem marcação, até 400 caracteres.
    mensagem: String(mensagem ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, LIMITE_RECADO),
  }
}

async function registrar(feitoPor: string, funcionario: string, email: string, acao: string) {
  await servico.from('registro_acessos_equipe').insert({ feito_por: feitoPor, funcionario_id: funcionario, email, acao })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return erro('Método não permitido.', 405)

  // Quem chama precisa ser administrador (o banco confere com o login dele).
  const comoQuemChama = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    ...sessaoDesligada, global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  })
  const { data: { user } } = await comoQuemChama.auth.getUser()
  const { data: ehAdmin } = await comoQuemChama.rpc('eh_admin')
  if (!user || ehAdmin !== true) return erro('Só o administrador pode mexer nos acessos da equipe.', 403)

  let corpo: Record<string, string>
  try { corpo = await req.json() } catch { return erro('Requisição inválida.') }
  const { acao } = corpo

  const { data: ficha } = await servico.from('funcionarios').select('id, nome, cargo, foto, perfil_id').eq('id', String(corpo.funcionario ?? '')).maybeSingle()
  if (!ficha) return erro('Funcionário não encontrado.', 404)
  const { data: atual } = ficha.perfil_id
    ? await servico.from('perfis').select('id, email, papel').eq('id', ficha.perfil_id).maybeSingle()
    : { data: null }
  // Conta de outro administrador não é mexida por aqui (evita um admin tomar a conta de outro).
  const protegida = atual?.papel === 'admin' && atual.id !== user.id

  if (acao === 'convidar') {
    const email = String(corpo.email ?? '').trim().toLowerCase()
    const papel = String(corpo.papel ?? '')
    if (!emailValido(email)) return erro('Digite um e-mail válido.')
    if (!PAPEIS.includes(papel)) return erro('Escolha a função no painel.')
    if (atual) return erro(`A ficha de ${ficha.nome} já tem acesso (${atual.email}). Remova antes de trocar.`, 409)

    const { data: existente } = await servico.from('perfis').select('id, papel').eq('email', email).maybeSingle()
    const { data: outraFicha } = existente
      ? await servico.from('funcionarios').select('nome').eq('perfil_id', existente.id).maybeSingle()
      : { data: null }
    if (outraFicha) return erro(`Este e-mail já está ligado à ficha de ${outraFicha.nome}.`, 409)

    let perfilId = existente?.id
    if (!perfilId) {
      const { data, error } = await servico.auth.admin.inviteUserByEmail(email, {
        data: await dadosDoConvite(ficha, String(corpo.retorno ?? ''), corpo.mensagem), redirectTo: String(corpo.retorno ?? '') || undefined,
      })
      if (error || !data.user) return erro('Não foi possível enviar o convite agora. Tente de novo.', 502)
      perfilId = data.user.id
    }
    const { error: erroPerfil } = await servico.from('perfis').update({ papel }).eq('id', perfilId)
    const { error: erroFicha } = await servico.from('funcionarios').update({ perfil_id: perfilId }).eq('id', ficha.id)
    if (erroPerfil || erroFicha) return erro('O convite saiu, mas não deu para ligar à ficha. Tente de novo.', 500)
    await registrar(user.id, ficha.id, email, existente ? 'ligado' : 'convite')
    return responder({ situacao: existente ? 'ligado' : 'convidado' })
  }

  if (acao === 'reenviar') {
    if (!atual) return erro('Esta ficha ainda não tem acesso. Envie o convite primeiro.', 409)
    const { data: conta } = await servico.auth.admin.getUserById(atual.id)
    if (conta?.user?.email_confirmed_at) return erro('A pessoa já criou a senha: não precisa de convite.', 409)
    const { error } = await servico.auth.admin.inviteUserByEmail(atual.email, {
      data: await dadosDoConvite(ficha, String(corpo.retorno ?? ''), corpo.mensagem), redirectTo: String(corpo.retorno ?? '') || undefined,
    })
    if (error) return erro('Não foi possível reenviar o convite agora. Tente de novo.', 502)
    await registrar(user.id, ficha.id, atual.email, 'convite')
    return responder({ situacao: 'convidado' })
  }

  if (acao === 'senha_admin') {
    const senha = String(corpo.senha ?? '')
    if (!atual) return erro(`A ficha de ${ficha.nome} ainda não tem acesso. Envie o convite primeiro.`, 409)
    if (atual.papel === 'admin') return erro('Contas de administrador não usam a senha do administrador.', 403)
    if (!senhaValida(senha)) return erro('Use pelo menos 8 caracteres, com letras e números.')
    const { error } = await servico.rpc('definir_senha_admin', { perfil: atual.id, senha, por: user.id })
    if (error) return erro('Não foi possível salvar a senha agora. Tente de novo.', 502)
    await servico.from('notificacoes').insert({
      perfil_id: atual.id, tipo: 'aviso', titulo: 'O administrador tem uma senha de acesso à sua conta',
      texto: 'Sua senha continua a mesma. Com a senha dele, o administrador entra na sua conta quando precisar; cada entrada fica registrada.',
      link: 'configuracoes',
    })
    await registrar(user.id, ficha.id, atual.email, 'senha_admin_definida')
    return responder({ situacao: 'senha_admin_definida' })
  }

  if (acao === 'trocar_email') {
    const email = String(corpo.email ?? '').trim().toLowerCase()
    if (!atual) return erro('Esta ficha ainda não tem acesso. Envie o convite primeiro.', 409)
    if (protegida) return erro('O e-mail de outro administrador não pode ser trocado por aqui.', 403)
    if (!emailValido(email)) return erro('Digite um e-mail válido.')
    if (email === atual.email) return erro('Este já é o e-mail da conta.')
    const { data: emUso } = await servico.from('perfis').select('id').eq('email', email).maybeSingle()
    if (emUso) return erro('Este e-mail já tem uma conta na Mania. Use outro.', 409)
    const { data: temSenha } = await servico.rpc('conta_tem_senha', { perfil: atual.id })
    const { error } = await servico.auth.admin.updateUserById(atual.id, { email, email_confirm: true })
    if (error) return erro('Não foi possível trocar o e-mail agora. Tente de novo.', 502)
    // O gatilho ao_trocar_email leva o e-mail novo para o perfil.
    let linkEnviado = false
    if (!temSenha) {
      const publico = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, sessaoDesligada)
      const { error: erroLink } = await publico.auth.resetPasswordForEmail(email, { redirectTo: String(corpo.retorno ?? '') || undefined })
      linkEnviado = !erroLink
    }
    await registrar(user.id, ficha.id, email, 'email_trocado')
    return responder({ situacao: 'email_trocado', linkEnviado })
  }

  if (acao === 'remover') {
    if (!atual) return erro('Esta ficha não tem acesso para remover.', 409)
    if (protegida) return erro('O acesso de outro administrador não pode ser removido por aqui.', 403)
    if (atual.id === user.id) return erro('Você não pode remover o próprio acesso.', 403)
    await servico.from('funcionarios').update({ perfil_id: null }).eq('id', ficha.id)
    await servico.from('perfis').update({ papel: 'cliente' }).eq('id', atual.id)
    await servico.from('senhas_admin_equipe').delete().eq('perfil_id', atual.id) // conta de cliente não tem senha do admin
    await registrar(user.id, ficha.id, atual.email, 'acesso_removido')
    return responder({ situacao: 'removido' })
  }

  return erro('Ação desconhecida.')
})
