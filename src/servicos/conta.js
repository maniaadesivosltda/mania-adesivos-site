// Dados da conta do cliente: perfil, pedidos, orçamentos, endereços e favoritos.
// O RLS do banco garante que cada cliente só lê e altera o que é dele.
import { supabase } from './supabase.js'
import * as demo from './demo.js'
import { modoDemo } from './demo.js'
import { sessaoAtual } from './autenticacao.js'

const CAMPOS_PERFIL = 'id, email, nome, telefone, cpf, papel, ativo, termos_aceitos_em, aceita_novidades, foto, email_pedidos, email_mensagens'

function cliente() {
  if (!supabase) throw new Error('Conta indisponível no momento.')
  return supabase
}

function falha(erro, padrao = 'Não foi possível carregar agora. Tente de novo.') {
  if (erro?.code === '23505') return new Error('Este CPF já está cadastrado em outra conta.')
  if (/Para alterar o CPF/.test(erro?.message ?? '')) return new Error('Para alterar o CPF, fale com a Mania.')
  return new Error(padrao)
}

async function idUsuario() {
  const sessao = await sessaoAtual()
  if (!sessao) throw new Error('Entre na sua conta primeiro.')
  return sessao.user.id
}

/** Perfil de quem está logado, ou null. */
export async function meuPerfil() {
  if (modoDemo) return demo.meuPerfil(...arguments)
  const sessao = await sessaoAtual()
  if (!sessao) return null
  const { data, error } = await cliente().from('perfis').select(CAMPOS_PERFIL).eq('id', sessao.user.id).maybeSingle()
  if (error) throw falha(error)
  return data
}

/** Atualiza só os campos que o cliente pode mudar. */
export async function atualizarPerfil(campos) {
  if (modoDemo) return demo.atualizarPerfil(...arguments)
  const id = await idUsuario()
  const permitidos = ['nome', 'telefone', 'cpf', 'termos_aceitos_em', 'aceita_novidades', 'email_pedidos', 'email_mensagens']
  const mudancas = Object.fromEntries(Object.entries(campos).filter(([k]) => permitidos.includes(k)))
  const { data, error } = await cliente().from('perfis').update(mudancas).eq('id', id).select(CAMPOS_PERFIL).single()
  if (error) throw falha(error, 'Não foi possível salvar. Confira os dados.')
  return data
}

export async function meusPedidos() {
  if (modoDemo) return demo.meusPedidos(...arguments)
  // A equipe também lê todos os pedidos (RLS); em Minha conta aparecem só os da própria pessoa.
  const id = await idUsuario()
  const { data, error } = await cliente()
    .from('pedidos')
    .select('id, numero, subtotal, status, entrega, endereco, observacoes, responsavel, criado_em, pedido_itens (produto_id, produto_nome, tamanho, acabamento, arte, quantidade, preco_unitario, taxa_arte)')
    .eq('cliente_id', id).order('criado_em', { ascending: false })
  if (error) throw falha(error)
  return data
}

export async function meusOrcamentos() {
  if (modoDemo) return demo.meusOrcamentos(...arguments)
  const id = await idUsuario()
  const { data, error } = await cliente()
    .from('orcamentos').select('id, numero, servico, medidas, detalhes, status, responsavel, criado_em').eq('cliente_id', id).order('criado_em', { ascending: false })
  if (error) throw falha(error)
  return data
}

// ---------- Foto de perfil ----------
/** Endereço da foto (bucket público "avatares"; na demonstração, a própria imagem). */
export function urlFoto(perfil) {
  if (!perfil?.foto) return null
  if (perfil.foto.startsWith('data:')) return perfil.foto
  return supabase?.storage.from('avatares').getPublicUrl(perfil.foto).data.publicUrl ?? null
}

/** Envia a foto (já recortada, JPEG) e grava no perfil. Nome novo a cada troca, para o navegador não mostrar a antiga. */
export async function trocarFoto(blob) {
  if (modoDemo) return demo.trocarFoto(blob)
  const id = await idUsuario()
  const caminho = `${id}/${Date.now()}.jpg`
  const { error } = await cliente().storage.from('avatares').upload(caminho, blob, { contentType: 'image/jpeg' })
  if (error) throw new Error('Não foi possível enviar a foto. Tente outra imagem.')
  const anterior = (await meuPerfil())?.foto
  const { data, error: erroPerfil } = await cliente().from('perfis').update({ foto: caminho }).eq('id', id).select(CAMPOS_PERFIL).single()
  if (erroPerfil) throw falha(erroPerfil, 'Não foi possível salvar a foto.')
  if (anterior) cliente().storage.from('avatares').remove([anterior]).catch(() => {})
  return data
}

export async function removerFoto() {
  if (modoDemo) return demo.trocarFoto(null)
  const id = await idUsuario()
  const anterior = (await meuPerfil())?.foto
  const { data, error } = await cliente().from('perfis').update({ foto: null }).eq('id', id).select(CAMPOS_PERFIL).single()
  if (error) throw falha(error, 'Não foi possível remover a foto.')
  if (anterior) cliente().storage.from('avatares').remove([anterior]).catch(() => {})
  return data
}

// ---------- Endereços ----------
const CAMPOS_ENDERECO = 'id, apelido, cep, logradouro, numero, complemento, bairro, cidade, uf, principal'

export async function meusEnderecos() {
  if (modoDemo) return demo.meusEnderecos(...arguments)
  const { data, error } = await cliente().from('enderecos').select(CAMPOS_ENDERECO)
    .order('principal', { ascending: false }).order('criado_em')
  if (error) throw falha(error)
  return data
}

/** Cria ou altera um endereço. Ao marcar como principal, desmarca os outros antes. */
export async function salvarEndereco(endereco) {
  if (modoDemo) return demo.salvarEndereco(...arguments)
  const id = await idUsuario()
  const { id: enderecoId, ...dados } = endereco
  if (dados.principal) {
    const { error } = await cliente().from('enderecos').update({ principal: false }).eq('cliente_id', id).eq('principal', true)
    if (error) throw falha(error, 'Não foi possível salvar o endereço.')
  }
  const consulta = enderecoId
    ? cliente().from('enderecos').update(dados).eq('id', enderecoId)
    : cliente().from('enderecos').insert(dados)
  const { error } = await consulta
  if (error) throw falha(error, 'Não foi possível salvar o endereço. Confira os campos.')
}

export async function excluirEndereco(enderecoId) {
  if (modoDemo) return demo.excluirEndereco(...arguments)
  const { error } = await cliente().from('enderecos').delete().eq('id', enderecoId)
  if (error) throw falha(error, 'Não foi possível excluir o endereço.')
}

/** Endereço em uma linha (usado no checkout e no WhatsApp). */
export const enderecoEmTexto = (e) =>
  [`${e.logradouro}, ${e.numero}`, e.complemento, e.bairro, `${e.cidade} – ${e.uf}`, `CEP ${e.cep.replace(/^(\d{5})(\d{3})$/, '$1-$2')}`]
    .filter(Boolean).join(', ')

// ---------- Favoritos ----------
export async function meusFavoritos() {
  if (modoDemo) return demo.meusFavoritos(...arguments)
  const { data, error } = await cliente().from('favoritos').select('produto_id').eq('cliente_id', id).order('criado_em', { ascending: false })
  if (error) throw falha(error)
  return data.map((f) => f.produto_id)
}

/** Liga ou desliga o favorito; devolve o novo estado. */
export async function alternarFavorito(produtoId, favoritar) {
  if (modoDemo) return demo.alternarFavorito(...arguments)
  await idUsuario()
  const tabela = cliente().from('favoritos')
  const { error } = favoritar ? await tabela.insert({ produto_id: produtoId }) : await tabela.delete().eq('produto_id', produtoId)
  if (error && error.code !== '23505') throw falha(error, 'Não foi possível salvar o favorito.')
  return favoritar
}

export const STATUS_PEDIDO = {
  novo: 'Recebido', em_atendimento: 'Em atendimento', em_producao: 'Em produção',
  pronto: 'Pronto', entregue: 'Entregue', cancelado: 'Cancelado',
}
export const STATUS_ORCAMENTO = { novo: 'Recebido', respondido: 'Respondido', aprovado: 'Aprovado', recusado: 'Recusado' }
