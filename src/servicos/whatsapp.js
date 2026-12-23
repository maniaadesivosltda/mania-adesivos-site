// Monta as mensagens e links do WhatsApp (orçamento e pedido).
import { dinheiro } from '../utils/formato.js'
import { totalItem } from './precos.js'

export const linkWhatsApp = (numero, texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`

const limpar = (v) => String(v ?? '').trim()

/** Medidas do orçamento ("Portas: …; Teto: …") uma por linha na mensagem. */
function linhasDasMedidas(medidas) {
  const partes = limpar(medidas).split('; ').filter(Boolean)
  if (!partes.length) return ['Medidas: A definir']
  return partes.length === 1 ? [`Medidas: ${partes[0]}`] : ['Medidas:', ...partes.map((p) => `• ${p}`)]
}

export function mensagemOrcamento({ nome, servico, medidas, detalhes, arquivo, numero, arquivoRecebido }) {
  const linhas = [
    numero ? `Olá, Mania Adesivos! Fiz o orçamento nº ${numero} pelo site.` : 'Olá, Mania Adesivos! Gostaria de solicitar um orçamento.',
    '',
    `Nome: ${limpar(nome)}`,
    `Serviço: ${limpar(servico)}`,
    ...linhasDasMedidas(medidas),
    `Detalhes: ${limpar(detalhes)}`,
  ]
  if (limpar(arquivo)) {
    linhas.push(arquivoRecebido
      ? `Arquivo de referência: ${limpar(arquivo)} (enviado pelo site)`
      : `Arquivo de referência: ${limpar(arquivo)} (vou anexar nesta conversa)`)
  }
  return linhas.join('\n')
}

function linhasDosItens(itens) {
  return itens.flatMap((item, i) => [
    `${i + 1}. ${item.nome} — ${item.quantidade}x`,
    `   ${item.tamanho} • ${item.acabamento}`,
    `   Arte: ${item.arte}${item.arquivo ? ` • arquivo: ${item.arquivo}` : ''}`,
    ...(item.taxaArte ? [`   Taxa da plataforma: ${dinheiro(item.taxaArte)}`] : []),
    `   ${dinheiro(totalItem(item))}`,
  ])
}

/** Carrinho enviado direto pelo WhatsApp (quem prefere não preencher o checkout). */
export function mensagemCarrinho({ itens, subtotal, precosDemonstrativos }) {
  const linhas = ['Olá, Mania Adesivos! Quero fazer este pedido pelo WhatsApp:', '', ...linhasDosItens(itens)]
  linhas.push('', `Subtotal: ${dinheiro(subtotal)}${precosDemonstrativos ? ' (valores a confirmar)' : ''}`)
  if (itens.some((i) => i.arquivo)) linhas.push('', 'Vou enviar os arquivos de arte nesta conversa.')
  return linhas.join('\n')
}

/** Orçamento direto pelo WhatsApp: só o serviço; o resto a pessoa conversa com a equipe. */
export const mensagemOrcamentoRapido = (servico) =>
  `Olá, Mania Adesivos! Quero um orçamento${servico ? ` de ${servico}` : ''}.`

/**
 * @param {object} p
 * @param {Array<{nome: string, tamanho: string, acabamento: string, arte: string, arquivo: string, quantidade: number, precoUnitario: number}>} p.itens
 * @param {number} [p.numero] número do pedido no banco, quando registrado
 * @param {boolean} [p.arquivosRecebidos] true se os arquivos foram enviados pelo site
 */
export function mensagemPedido({ itens, cliente, subtotal, precosDemonstrativos, numero, arquivosRecebidos }) {
  const linhas = [numero ? `Olá, Mania Adesivos! Fiz o pedido nº ${numero} pelo site.` : 'Olá, Mania Adesivos! Quero fazer um pedido pelo site.', '']
  linhas.push(...linhasDosItens(itens))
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
