// Painel da equipe: todos os pedidos, orçamentos e clientes, e mudança de status.
// Quem decide o acesso é o banco (políticas "equipe" e função alterar_status); aqui só se consulta.
import { supabase } from './supabase.js'
import * as demo from './demo.js'
import { modoDemo } from './demo.js'

export const PAPEIS_EQUIPE = ['admin', 'atendimento', 'producao']
export const NOME_PAPEL = { cliente: 'Cliente', atendimento: 'Atendimento', producao: 'Produção', admin: 'Administrador' }
export const ehEquipe = (perfil) => Boolean(perfil?.ativo && PAPEIS_EQUIPE.includes(perfil.papel))

const falha = () => new Error('Não foi possível carregar o painel. Tente de novo.')

export async function todosPedidos() {
  if (modoDemo) return demo.todosPedidos(...arguments)
  const { data, error } = await supabase.from('pedidos')
    .select('id, numero, cliente_id, cliente_nome, cliente_telefone, entrega, endereco, observacoes, subtotal, status, criado_em, pedido_itens (produto_nome, tamanho, acabamento, arte, arquivo, quantidade, preco_unitario, taxa_arte)')
    .order('criado_em', { ascending: false }).limit(300)
  if (error) throw falha()
  return data
}

export async function todosOrcamentos() {
  if (modoDemo) return demo.todosOrcamentos(...arguments)
  const { data, error } = await supabase.from('orcamentos')
    .select('id, numero, cliente_id, nome, servico, medidas, detalhes, arquivo, status, criado_em')
    .order('criado_em', { ascending: false }).limit(300)
  if (error) throw falha()
  return data
}

/** Perfis com a quantidade de pedidos de cada um. */
export async function todosClientes() {
  if (modoDemo) return demo.todosClientes(...arguments)
  const [perfis, pedidos] = await Promise.all([
    supabase.from('perfis').select('id, email, nome, telefone, cpf, papel, ativo, criado_em').order('nome'),
    supabase.from('pedidos').select('cliente_id').not('cliente_id', 'is', null),
  ])
  if (perfis.error || pedidos.error) throw falha()
  const contagem = new Map()
  pedidos.data.forEach((p) => contagem.set(p.cliente_id, (contagem.get(p.cliente_id) ?? 0) + 1))
  return perfis.data.map((p) => ({ ...p, pedidos: contagem.get(p.id) ?? 0 }))
}

/** tipo: 'pedido' ou 'orcamento'. */
export async function alterarStatus(tipo, id, status) {
  if (modoDemo) return demo.alterarStatus(...arguments)
  const { error } = await supabase.rpc('alterar_status', { tipo, registro: id, novo_status: status })
  if (error) throw new Error('Não foi possível mudar o status.')
}
