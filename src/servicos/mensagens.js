// Chat do pedido/orçamento entre o cliente e a equipe. Quem pode ler e escrever o banco decide (RLS);
// autor, "é da equipe" e horário também vêm do banco. No modo demonstração fica no navegador.
import { supabase } from './supabase.js'
import * as demo from './demo.js'
import { modoDemo } from './demo.js'

export const LIMITE_MENSAGEM = 1000
const CAMPOS = 'id, pedido_id, orcamento_id, autor_nome, da_equipe, texto, criado_em, lida_em'

/** { tipo: 'pedido' | 'orcamento', id } → filtro da coluna. */
const coluna = (tipo) => (tipo === 'pedido' ? 'pedido_id' : 'orcamento_id')

/** Texto pronto para enviar, ou erro com a mensagem para a tela. */
export function validarMensagem(texto) {
  const limpo = String(texto ?? '').trim()
  if (!limpo) return { erro: 'Escreva a mensagem.' }
  if (limpo.length > LIMITE_MENSAGEM) return { erro: `No máximo ${LIMITE_MENSAGEM} caracteres.` }
  return { texto: limpo }
}

export async function listarMensagens(conversa) {
  if (modoDemo) return demo.listarMensagens(conversa)
  const { data, error } = await supabase.from('mensagens').select(CAMPOS)
    .eq(coluna(conversa.tipo), conversa.id).order('criado_em').order('id')
  if (error) throw new Error('Não foi possível carregar as mensagens.')
  return data
}

export async function enviarMensagem(conversa, texto) {
  const valida = validarMensagem(texto)
  if (valida.erro) throw new Error(valida.erro)
  if (modoDemo) return demo.enviarMensagem(conversa, valida.texto)
  const { data, error } = await supabase.from('mensagens')
    .insert({ [coluna(conversa.tipo)]: conversa.id, texto: valida.texto }).select(CAMPOS).single()
  if (error) throw new Error(error.code === '42501' ? 'Você não pode enviar mensagens neste pedido.' : 'Não foi possível enviar. Tente de novo.')
  return data
}

export async function marcarLidas(conversa) {
  if (modoDemo) return demo.marcarMensagensLidas(conversa)
  await supabase.rpc('marcar_mensagens_lidas', {
    pedido: conversa.tipo === 'pedido' ? conversa.id : null, orcamento: conversa.tipo === 'orcamento' ? conversa.id : null,
  })
}

/**
 * Mensagens ainda não lidas, vindas do outro lado: { 'pedido:id': n, 'orcamento:id': n }.
 * daEquipe: true para contar as mensagens da equipe (visão do cliente); false para as do cliente (visão da equipe).
 */
export async function naoLidas({ daEquipe }) {
  if (modoDemo) return demo.mensagensNaoLidas({ daEquipe })
  const { data, error } = await supabase.from('mensagens').select('pedido_id, orcamento_id')
    .is('lida_em', null).eq('da_equipe', daEquipe)
  if (error) return {}
  return contar(data)
}

export function contar(lista) {
  const total = {}
  for (const m of lista) {
    const chave = m.pedido_id ? `pedido:${m.pedido_id}` : `orcamento:${m.orcamento_id}`
    total[chave] = (total[chave] ?? 0) + 1
  }
  return total
}

const INTERVALO_CONSULTA_MS = 8000

/**
 * Avisa quando chega mensagem nova nesta conversa. Devolve a função para parar.
 * Usa o Realtime do Supabase; se ele não estiver disponível (ex.: desligado no banco local), consulta a cada 8 s.
 */
export function ouvirMensagens(conversa, aoChegar) {
  if (modoDemo) return demo.ouvirMensagens(conversa, aoChegar)
  const vistas = new Set()
  const entregar = (m) => { if (!vistas.has(m.id)) { vistas.add(m.id); aoChegar(m) } }
  let relogio = null
  const consultar = () => listarMensagens(conversa).then((lista) => lista.forEach(entregar)).catch(() => {})
  listarMensagens(conversa).then((lista) => lista.forEach((m) => vistas.add(m.id))).catch(() => {})
  const canal = supabase.channel(`mensagens-${conversa.tipo}-${conversa.id}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensagens', filter: `${coluna(conversa.tipo)}=eq.${conversa.id}` },
      (carga) => entregar(carga.new))
    .subscribe((situacao) => {
      if (situacao === 'SUBSCRIBED' || relogio) return
      // Sem Realtime (ex.: desligado no banco local): para de tentar conectar e passa a consultar.
      relogio = setInterval(consultar, INTERVALO_CONSULTA_MS)
      supabase.removeChannel(canal)
    })
  return () => { clearInterval(relogio); supabase.removeChannel(canal) }
}
