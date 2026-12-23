// Acesso da equipe ao painel: convite por e-mail, senha definida pelo administrador e remoção.
// Quem decide é a Edge Function equipe-acesso (confere se é administrador); a leitura vem da
// função acessos_equipe() e da tabela registro_acessos_equipe, que só o administrador enxerga.
import { supabase } from './supabase.js'
import * as demo from './demo.js'
import { modoDemo } from './demo.js'

export const PAPEIS_CONVITE = { atendimento: 'Atendimento', producao: 'Produção', admin: 'Administrador' }
export const ACOES_REGISTRO = {
  convite: 'enviou o convite para', ligado: 'ligou a conta', senha_definida: 'definiu uma senha para', acesso_removido: 'removeu o acesso de',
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

/** [{ funcionario_id, perfil_id, email, papel, convite_aceito, ultimo_acesso }] */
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
export async function convidarFuncionario({ funcionario, email, papel }, retorno) {
  if (modoDemo) return demo.convidarFuncionario({ funcionario, email, papel })
  return chamar({ acao: 'convidar', funcionario, email: email.trim().toLowerCase(), papel, retorno })
}

export async function reenviarConvite({ funcionario }, retorno) {
  if (modoDemo) return demo.reenviarConvite({ funcionario })
  return chamar({ acao: 'reenviar', funcionario, retorno })
}

export async function definirSenhaFuncionario({ funcionario, senha }) {
  if (modoDemo) return demo.definirSenhaFuncionario({ funcionario, senha })
  return chamar({ acao: 'definir_senha', funcionario, senha })
}

export async function removerAcesso({ funcionario }) {
  if (modoDemo) return demo.removerAcesso({ funcionario })
  return chamar({ acao: 'remover', funcionario })
}
