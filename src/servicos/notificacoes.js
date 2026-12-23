// Notificações do site (sininho). Nascem no banco por gatilho: status do pedido/orçamento mudou
// ou a equipe respondeu no chat. Aqui só se lê e marca como lida. No modo demonstração ficam no navegador.
import { supabase } from './supabase.js'
import * as demo from './demo.js'
import { modoDemo } from './demo.js'

const CAMPOS = 'id, tipo, titulo, texto, link, criado_em, lida_em'
const LIMITE = 30
const INTERVALO_CONSULTA_MS = 30000

export async function minhasNotificacoes() {
  if (modoDemo) return demo.minhasNotificacoes()
  if (!supabase) return []
  const { data, error } = await supabase.from('notificacoes').select(CAMPOS).order('criado_em', { ascending: false }).limit(LIMITE)
  if (error) throw new Error('Não foi possível carregar as notificações.')
  return data
}

export async function marcarNotificacoesLidas(ids) {
  if (!ids.length) return
  if (modoDemo) return demo.marcarNotificacoesLidas(ids)
  await supabase.from('notificacoes').update({ lida_em: new Date().toISOString() }).in('id', ids).is('lida_em', null)
}

/** Chama `aoMudar` quando chega notificação nova (Realtime; sem ele, consulta a cada 30 s). Devolve a função para parar. */
export function ouvirNotificacoes(perfilId, aoMudar) {
  if (modoDemo) return demo.ouvirNotificacoes(aoMudar)
  if (!supabase) return () => {}
  let relogio = null
  const canal = supabase.channel(`notificacoes-${perfilId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'notificacoes', filter: `perfil_id=eq.${perfilId}` }, () => aoMudar())
    .subscribe((situacao) => {
      if (situacao === 'SUBSCRIBED' || relogio) return
      // Sem Realtime (ex.: desligado no banco local): para de tentar conectar e passa a consultar.
      relogio = setInterval(aoMudar, INTERVALO_CONSULTA_MS)
      supabase.removeChannel(canal)
    })
  return () => { clearInterval(relogio); supabase.removeChannel(canal) }
}

/** "agora", "há 5 min", "há 2 h", "ontem", "12/12". */
export function quandoFoi(iso, agora = new Date()) {
  const minutos = Math.floor((agora - new Date(iso)) / 60000)
  if (minutos < 1) return 'agora'
  if (minutos < 60) return `há ${minutos} min`
  if (minutos < 24 * 60) return `há ${Math.floor(minutos / 60)} h`
  if (minutos < 48 * 60) return 'ontem'
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}
