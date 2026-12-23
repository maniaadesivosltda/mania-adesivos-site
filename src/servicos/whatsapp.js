// Monta as mensagens e links do WhatsApp (orçamento e pedido).
import { dinheiro } from '../utils/formato.js'
import { totalItem } from './precos.js'

export const linkWhatsApp = (numero, texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`

const limpar = (v) => String(v ?? '').trim()

export function mensagemOrcamento({ nome, servico, medidas, detalhes, arquivo, numero, arquivoRecebido }) {
  const linhas = [
    numero ? `Olá, Mania Adesivos! Fiz o orçamento nº ${numero} pelo site.` : 'Olá, Mania Adesivos! Gostaria de solicitar um orçamento.',
    '',
    `Nome: ${limpar(nome)}`,
    `Serviço: ${limpar(servico)}`,
    `Medidas / veículo: ${limpar(medidas) || 'A definir'}`,
    `Detalhes: ${limpar(detalhes)}`,
  ]
  if (limpar(arquivo)) {
    linhas.push(arquivoRecebido
      ? `Arquivo de referência: ${limpar(arquivo)} (enviado pelo site)`
      : `Arquivo de referência: ${limpar(arquivo)} (vou anexar nesta conversa)`)
  }
  return linhas.join('\n')
}

/**
 * @param {object} p
 * @param {Array<{nome: string, tamanho: string, acabamento: string, arte: string, arquivo: string, quantidade: number, precoUnitario: number}>} p.itens
 * @param {number} [p.numero] número do pedido no banco, quando registrado
 * @param {boolean} [p.arquivosRecebidos] true se os arquivos foram enviados pelo site
 */
export function mensagemPedido({ itens, cliente, subtotal, precosDemonstrativos, numero, arquivosRecebidos }) {
  const linhas = [numero ? `Olá, Mania Adesivos! Fiz o pedido nº ${numero} pelo site.` : 'Olá, Mania Adesivos! Quero fazer um pedido pelo site.', '']
  itens.forEach((item, i) => {
    linhas.push(`${i + 1}. ${item.nome} — ${item.quantidade}x`)
    linhas.push(`   ${item.tamanho} • ${item.acabamento}`)
    linhas.push(`   Arte: ${item.arte}${item.arquivo ? ` • arquivo: ${item.arquivo}` : ''}`)
    if (item.taxaArte) linhas.push(`   Taxa da plataforma: ${dinheiro(item.taxaArte)}`)
    linhas.push(`   ${dinheiro(totalItem(item))}`)
  })
  linhas.push('', `Subtotal: ${dinheiro(subtotal)}${precosDemonstrativos ? ' (valores a confirmar)' : ''}`)
  linhas.push('', `Nome: ${limpar(cliente.nome)}`, `Telefone: ${limpar(cliente.telefone)}`)
  linhas.push(cliente.entrega === 'entrega'
    ? `Recebimento: entrega em ${limpar(cliente.endereco)} (taxa a combinar)`
    : 'Recebimento: retirada na Mania Adesivos')
  if (limpar(cliente.observacoes)) linhas.push(`Observações: ${limpar(cliente.observacoes)}`)
  if (itens.some((i) => i.arquivo)) {
    linhas.push('', arquivosRecebidos ? 'Os arquivos de arte foram enviados pelo site.' : 'Vou anexar os arquivos de arte nesta conversa.')
  }
  return linhas.join('\n')
}
