// Registro de pedidos, orçamentos e arquivos de arte no banco.
// Sem banco configurado, as funções devolvem null e o site segue só com o WhatsApp.
import { supabase, bancoConfigurado } from './supabase.js'
import * as demo from './demo.js'
import { modoDemo } from './demo.js'

/** Há onde registrar pedidos e orçamentos (banco ou modo demonstração)? */
export const registroDisponivel = bancoConfigurado || modoDemo

/** Nome de arquivo seguro para o storage (sem acentos, espaços ou barras). */
export function nomeArquivoSeguro(nome) {
  const limpo = String(nome).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/-+/g, '-').replace(/^[.-]+|-+$/g, '')
  return (limpo || 'arquivo').slice(-120)
}

/** Envia o arquivo para o bucket "artes" e devolve o caminho salvo. */
export async function enviarArquivo(arquivo) {
  if (!bancoConfigurado || !arquivo) return null
  const caminho = `entrada/${crypto.randomUUID()}/${nomeArquivoSeguro(arquivo.name)}`
  const { error } = await supabase.storage.from('artes').upload(caminho, arquivo, { contentType: arquivo.type })
  if (error) throw error
  return caminho
}

/** Registra o pedido. O banco recalcula os preços e devolve número e subtotal. */
export async function registrarPedido(cliente, itens) {
  if (modoDemo) return demo.registrarPedido(...arguments)
  if (!bancoConfigurado) return null
  const { data, error } = await supabase.rpc('criar_pedido', { cliente, itens })
  if (error) throw error
  return data[0]
}

export async function registrarOrcamento(dados) {
  if (modoDemo) return demo.registrarOrcamento(...arguments)
  if (!bancoConfigurado) return null
  const { data, error } = await supabase.rpc('criar_orcamento', { dados })
  if (error) throw error
  return data[0]
}
