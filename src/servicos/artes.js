// Artes do editor salvas na conta do cliente (tabela public.artes, protegida por RLS).
import { supabase } from './supabase.js'
import * as demo from './demo.js'
import { modoDemo } from './demo.js'

function cliente() {
  if (!supabase) throw new Error('Entre na sua conta para salvar artes.')
  return supabase
}

export async function minhasArtes() {
  if (modoDemo) return demo.minhasArtes(...arguments)
  const { data, error } = await cliente().from('artes')
    .select('id, nome, produto_id, tamanho, previa, atualizado_em').order('atualizado_em', { ascending: false })
  if (error) throw new Error('Não foi possível carregar suas artes.')
  return data.map((a) => ({ ...a, formato: a.tamanho }))
}

export async function abrirArte(id) {
  if (modoDemo) return demo.abrirArte(...arguments)
  const { data, error } = await cliente().from('artes')
    .select('id, nome, produto_id, tamanho, largura_mm, altura_mm, conteudo').eq('id', id).maybeSingle()
  if (error || !data) throw new Error('Arte não encontrada.')
  return data
}

/** Cria (sem id) ou atualiza uma arte; devolve o id. */
export async function salvarArte({ id, nome, produtoId, tamanho, larguraMm, alturaMm, conteudo, previa }) {
  if (modoDemo) return demo.salvarArte(...arguments)
  const dados = { nome: nome.trim().slice(0, 60) || 'Minha arte', produto_id: produtoId, tamanho, largura_mm: larguraMm, altura_mm: alturaMm, conteudo, previa }
  const consulta = id
    ? cliente().from('artes').update(dados).eq('id', id).select('id').single()
    : cliente().from('artes').insert(dados).select('id').single()
  const { data, error } = await consulta
  if (error) {
    if (/conteudo/.test(error.message ?? '')) throw new Error('A arte ficou grande demais para salvar. Use imagens menores.')
    throw new Error('Não foi possível salvar a arte. Tente de novo.')
  }
  return data.id
}

export async function excluirArte(id) {
  if (modoDemo) return demo.excluirArte(...arguments)
  const { error } = await cliente().from('artes').delete().eq('id', id)
  if (error) throw new Error('Não foi possível excluir a arte.')
}
