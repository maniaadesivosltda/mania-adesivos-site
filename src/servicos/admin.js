// Painel da equipe: pedidos, orçamentos, clientes, encaminhamento e depoimentos.
// Quem decide o acesso é o banco (políticas "equipe" e função alterar_status); aqui só se consulta.
import { supabase } from './supabase.js'
import * as demo from './demo.js'
import { modoDemo } from './demo.js'
import { comFotos } from './equipe.js'

export const PAPEIS_EQUIPE = ['admin', 'atendimento', 'producao']
export const NOME_PAPEL = { cliente: 'Cliente', atendimento: 'Atendimento', producao: 'Produção', admin: 'Administrador' }
export const ehEquipe = (perfil) => Boolean(perfil?.ativo && PAPEIS_EQUIPE.includes(perfil.papel))
export const ehAdmin = (perfil) => Boolean(perfil?.ativo && perfil.papel === 'admin')

const falha = () => new Error('Não foi possível carregar o painel. Tente de novo.')

export async function todosPedidos() {
  if (modoDemo) return demo.todosPedidos(...arguments)
  const { data, error } = await supabase.from('pedidos')
    .select('id, numero, responsavel, cliente_id, cliente_nome, cliente_telefone, entrega, endereco, observacoes, subtotal, status, criado_em, pedido_itens (produto_nome, tamanho, acabamento, arte, arquivo, quantidade, preco_unitario, taxa_arte)')
    .order('criado_em', { ascending: false }).limit(300)
  if (error) throw falha()
  return data
}

export async function todosOrcamentos() {
  if (modoDemo) return demo.todosOrcamentos(...arguments)
  const { data, error } = await supabase.from('orcamentos')
    .select('id, numero, responsavel, cliente_id, nome, servico, medidas, detalhes, arquivo, status, criado_em')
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

/** Ficha de funcionário de quem está logado (id), ou null para quem não tem ficha. */
export async function meuFuncionario() {
  if (modoDemo) return demo.meuFuncionario(...arguments)
  const { data, error } = await supabase.rpc('meu_funcionario')
  if (error) throw falha()
  return data
}

/** Passa um pedido ou orçamento para outro funcionário (null = sem responsável). */
export async function encaminhar(tipo, id, funcionario) {
  if (modoDemo) return demo.encaminhar(...arguments)
  const { error } = await supabase.rpc('encaminhar', { tipo, registro: id, funcionario: funcionario || null })
  if (error) throw new Error('Não foi possível encaminhar.')
}

/** Só o administrador: muda quem cuida de um serviço (vale para os próximos pedidos e orçamentos). */
export async function definirResponsavelArea(area, funcionario) {
  if (modoDemo) return demo.definirResponsavelArea(...arguments)
  const { error } = await supabase.rpc('definir_responsavel_area', { area, funcionario: funcionario || null })
  if (error) throw new Error(error.code === '42501' ? 'Só o administrador muda o encaminhamento.' : 'Não foi possível salvar.')
}

export async function todosDepoimentos() {
  if (modoDemo) return demo.todosDepoimentos(...arguments)
  const { data, error } = await supabase.from('depoimentos')
    .select('id, nome, texto, nota, funcionario, foto, status, criado_em').order('criado_em', { ascending: false }).limit(300)
  if (error) throw falha()
  return comFotos(data)
}

/** Só o administrador: status 'aprovado', 'recusado' ou 'pendente'. */
export async function moderarDepoimento(id, status) {
  if (modoDemo) return demo.moderarDepoimento(...arguments)
  const { error } = await supabase.rpc('moderar_depoimento', { depoimento: id, novo_status: status })
  if (error) throw new Error(error.code === '42501' ? 'Só o administrador aprova depoimentos.' : 'Não foi possível salvar.')
}

/** Só o administrador: cria (sem id) ou altera um serviço do orçamento. Devolve o id. */
export async function salvarServicoOrcamento(servico) {
  if (modoDemo) return demo.salvarServicoOrcamento(servico)
  const { data, error } = await supabase.rpc('salvar_servico_orcamento', { dados: servico })
  if (error) {
    const conhecida = /^(Nome do serviço inválido|Ícone inválido|Configuração inválida|Já existe um serviço com esse nome)$/.test(error.message)
    throw new Error(error.code === '42501' ? 'Só o administrador edita o orçamento.' : conhecida ? `${error.message}.` : 'Não foi possível salvar.')
  }
  return data
}

/** Só o administrador: tamanhos, materiais e tamanho personalizado de um produto (editor e loja). */
export async function salvarProdutoEditor(produto) {
  if (modoDemo) return demo.salvarProdutoEditor(produto)
  const { error } = await supabase.rpc('salvar_produto_editor', { dados: produto })
  if (error) {
    const conhecida = /^(Produto não encontrado|Opções inválidas|Nomes repetidos)$/.test(error.message)
    throw new Error(error.code === '42501' ? 'Só o administrador edita os produtos.' : conhecida ? `${error.message}.` : 'Não foi possível salvar.')
  }
}
