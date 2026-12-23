// Regras do orçamento sem DOM: transforma as medidas escolhidas em texto (vai para o banco e para o WhatsApp).

const numero = (v) => String(v ?? '').trim().replace(/[^\d.,]/g, '').slice(0, 6)

/**
 * @param {object} p
 * @param {{rotulo: string, valor: string}|null} p.extra  ex.: modelo do veículo
 * @param {Array<{nome: string, marcada: boolean, largura: string, altura: string}>} p.partes
 * @param {boolean} p.medirNaLoja
 * @param {string} p.quantidade
 * @param {string} p.livre
 */
export function textoDasMedidas({ extra = null, partes = [], medirNaLoja = false, quantidade = '', livre = '' }) {
  const linhas = []
  if (extra?.valor?.trim()) linhas.push(`${extra.rotulo}: ${extra.valor.trim()}`)
  for (const p of partes.filter((x) => x.marcada)) {
    const l = numero(p.largura)
    const a = numero(p.altura)
    linhas.push(`${p.nome}: ${l && a ? `${l} × ${a} cm` : 'a medir'}`)
  }
  if (medirNaLoja) linhas.push('Medidas: a equipe mede ou combina com o cliente')
  if (quantidade) linhas.push(`Quantidade: ${quantidade === 'outra' ? 'a combinar' : quantidade}`)
  if (livre.trim()) linhas.push(livre.trim())
  return linhas.join('; ')
}
