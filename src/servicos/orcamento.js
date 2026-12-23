// Regras do orçamento sem DOM: medidas escolhidas → texto (vai para o banco e para o WhatsApp),
// quantidade dentro dos limites do serviço e limpeza da configuração editada no painel.

const numero = (v) => String(v ?? '').trim().replace(/[^\d.,]/g, '').slice(0, 7)
const cm = (v) => String(v).replace('.', ',')

/** Texto de um tamanho: "Porta inteira (110 × 60 cm)" ou "110 × 60 cm". */
export const textoTamanho = (t) => `${t.nome ? `${t.nome} (` : ''}${cm(t.largura)} × ${cm(t.altura)} cm${t.nome ? ')' : ''}`

/** Quantidade aceita pelo serviço (inteiro entre mínimo e máximo)? */
export function quantidadeValida(valor, config) {
  if (!config) return true
  const n = Number(valor)
  return Number.isInteger(n) && n >= config.minimo && n <= config.maximo
}

/**
 * @param {object} p
 * @param {{rotulo: string, valor: string}|null} [p.categoria]  ex.: Tipo de veículo: SUV
 * @param {{rotulo: string, valor: string}|null} [p.extra]      ex.: Modelo e ano
 * @param {Array<{nome: string, tamanho?: {nome?: string, largura: number, altura: number}|null, largura?: string, altura?: string}>} [p.partes] só as marcadas
 * @param {{rotulo: string, valor: number|string}|null} [p.quantidade]
 * @param {boolean} [p.medirNaLoja]
 * @param {string} [p.livre]
 */
export function textoDasMedidas({ categoria = null, extra = null, partes = [], quantidade = null, medirNaLoja = false, livre = '' }) {
  const linhas = []
  if (categoria?.valor) linhas.push(`${categoria.rotulo}: ${categoria.valor}`)
  if (extra?.valor?.trim()) linhas.push(`${extra.rotulo}: ${extra.valor.trim()}`)
  for (const p of partes) {
    const l = numero(p.largura)
    const a = numero(p.altura)
    const medida = p.tamanho ? textoTamanho(p.tamanho) : l && a ? `${l} × ${a} cm` : 'a medir'
    linhas.push(`${p.nome}: ${medida}`)
  }
  if (medirNaLoja) linhas.push('Medidas: a equipe mede ou combina com o cliente')
  if (quantidade?.valor) linhas.push(`${quantidade.rotulo}: ${quantidade.valor}`)
  if (livre.trim()) linhas.push(livre.trim())
  return linhas.join('; ')
}

const texto = (v, max) => String(v ?? '').trim().slice(0, max)
const icone = (v) => (/^[a-z0-9-]{1,40}$/.test(String(v)) ? String(v) : 'outro')
const positivo = (v) => Number(String(v).replace(',', '.')) > 0
const medida = (v) => Math.round(Math.min(10000, Math.max(0.1, Number(String(v).replace(',', '.')) || 0)) * 10) / 10

/** Limpa a configuração editada no painel (mesmas regras do banco: orcamento_config_valida). */
export function limparConfigOrcamento(c = {}) {
  const config = {}
  const opcoes = (c.categorias?.opcoes ?? []).filter((o) => texto(o.nome, 40)).slice(0, 30)
  if (opcoes.length) {
    config.categorias = { rotulo: texto(c.categorias.rotulo, 40) || 'Tipo', opcoes: opcoes.map((o) => ({ nome: texto(o.nome, 40), icone: icone(o.icone) })) }
  }
  const partes = (c.partes ?? []).filter((p) => texto(p.nome, 60)).slice(0, 30)
  if (partes.length) {
    config.partes = partes.map((p) => ({
      nome: texto(p.nome, 60),
      icone: icone(p.icone),
      tamanhos: (p.tamanhos ?? []).filter((t) => texto(t.nome, 40) && positivo(t.largura) && positivo(t.altura)).slice(0, 20)
        .map((t) => ({ nome: texto(t.nome, 40), largura: medida(t.largura), altura: medida(t.altura) })),
    }))
  } else if (c.medidaLivre !== false) {
    config.medidaLivre = true
  }
  const q = c.quantidade
  if (q) {
    const minimo = Math.max(1, Math.round(Number(q.minimo) || 1))
    const maximo = Math.min(1000000, Math.max(minimo, Math.round(Number(q.maximo) || minimo)))
    const lista = [...new Set((q.opcoes ?? []).map((n) => Math.round(Number(n))).filter((n) => n >= minimo && n <= maximo))].sort((a, b) => a - b).slice(0, 20)
    config.quantidade = { rotulo: texto(q.rotulo, 40) || 'Quantidade', opcoes: lista, minimo, maximo }
  }
  if (texto(c.extra?.rotulo, 40)) config.extra = { rotulo: texto(c.extra.rotulo, 40), exemplo: texto(c.extra.exemplo, 80) }
  return config
}
