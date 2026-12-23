// Acesso da equipe ao painel: convite por e-mail, senha do administrador e remoção.
// Quem decide é a Edge Function equipe-acesso (confere se é administrador); a leitura vem da
// função acessos_equipe() e da tabela registro_acessos_equipe, que só o administrador enxerga.
import { supabase } from './supabase.js'
import * as demo from './demo.js'
import { modoDemo } from './demo.js'

export const PAPEIS_CONVITE = { atendimento: 'Atendimento', producao: 'Produção', admin: 'Administrador' }
export const ACOES_REGISTRO = {
  convite: 'enviou o convite para', ligado: 'ligou a conta', senha_definida: 'definiu uma senha para', acesso_removido: 'removeu o acesso de',
  senha_admin_definida: 'definiu a senha do administrador de', email_trocado: 'trocou o e-mail para', entrada_admin: 'entrou com a senha do administrador em',
}

async function chamar(corpo) {
  const { data, error } = await supabase.functions.invoke('equipe-acesso', { body: corpo })
  if (error) {
    let mensagem = 'Não foi possível concluir agora. Tente de novo.'
    try { mensagem = (await error.context.json()).error || mensagem } catch { /* resposta sem corpo */ }
    throw new Error(mensagem)
  }
  return data
}

/** [{ funcionario_id, perfil_id, email, papel, convite_aceito, ultimo_acesso, senha_admin_em }] */
export async function acessosEquipe() {
  if (modoDemo) return demo.acessosEquipe()
  const { data, error } = await supabase.rpc('acessos_equipe')
  if (error) throw new Error('Não foi possível carregar os acessos da equipe.')
  return data
}

export async function registroAcessos() {
  if (modoDemo) return demo.registroAcessos()
  const { data, error } = await supabase.from('registro_acessos_equipe')
    .select('id, feito_por, funcionario_id, email, acao, criado_em').order('criado_em', { ascending: false }).limit(50)
  if (error) throw new Error('Não foi possível carregar o histórico de acessos.')
  return data
}

/** `retorno`: página onde a pessoa cria a senha ao abrir o convite. */
/** `mensagem`: recado do administrador que vai no e-mail do convite (opcional). */
export async function convidarFuncionario({ funcionario, email, papel, mensagem = '' }, retorno) {
  if (modoDemo) return demo.convidarFuncionario({ funcionario, email, papel })
  return chamar({ acao: 'convidar', funcionario, email: email.trim().toLowerCase(), papel, retorno, mensagem })
}

export async function reenviarConvite({ funcionario, mensagem = '' }, retorno) {
  if (modoDemo) return demo.reenviarConvite({ funcionario })
  return chamar({ acao: 'reenviar', funcionario, retorno, mensagem })
}

/** Segunda senha da conta, só do administrador: a senha própria do funcionário não muda. */
export async function definirSenhaAdmin({ funcionario, senha }) {
  if (modoDemo) return demo.definirSenhaAdmin({ funcionario, senha })
  return chamar({ acao: 'senha_admin', funcionario, senha })
}

/** Mesmo login com e-mail novo: senha do administrador, histórico e pedidos continuam. */
export async function trocarEmailFuncionario({ funcionario, email }, retorno) {
  if (modoDemo) return demo.trocarEmailFuncionario({ funcionario, email })
  return chamar({ acao: 'trocar_email', funcionario, email: email.trim().toLowerCase(), retorno })
}

export async function removerAcesso({ funcionario }) {
  if (modoDemo) return demo.removerAcesso({ funcionario })
  return chamar({ acao: 'remover', funcionario })
}
