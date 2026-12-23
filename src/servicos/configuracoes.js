// Configurações do site que o administrador liga e desliga no painel (tabela "configuracoes").
// Leitura pública; só o administrador grava (função definir_configuracao no banco).
import { supabase, bancoConfigurado } from './supabase.js'
import * as demo from './demo.js'
import { modoDemo } from './demo.js'

/** Valores usados quando o banco não responde. */
export const CONFIGURACOES_PADRAO = { pedir_avaliacao_google: true, exibir_precos: true }

export async function lerConfiguracoes() {
  if (modoDemo) return demo.configuracoes()
  if (!bancoConfigurado) return { ...CONFIGURACOES_PADRAO }
  const { data, error } = await supabase.from('configuracoes').select('chave, valor')
  if (error) return { ...CONFIGURACOES_PADRAO }
  return { ...CONFIGURACOES_PADRAO, ...Object.fromEntries(data.map((c) => [c.chave, c.valor])) }
}

export async function definirConfiguracao(chave, valor) {
  if (modoDemo) return demo.definirConfiguracao(chave, valor)
  const { error } = await supabase.rpc('definir_configuracao', { p_chave: chave, p_valor: valor })
  if (error) throw new Error(error.code === '42501' ? 'Só o administrador muda as configurações.' : 'Não foi possível salvar.')
}
