// Regras dos produtos do editor (tamanhos, materiais, tamanho personalizado). Iguais às do banco
// (salvar_produto_editor), para o painel avisar antes de enviar.
const MAX_OPCOES = 20
const LIMITE_LIVRE = { minimo: 1, maximo: 500 }

/** "12,5" → 12.5; vazio ou inválido → NaN. */
const numero = (texto) => Number(String(texto ?? '').trim().replace(',', '.'))

/**
 * Lê e valida os dados do formulário (mesmas regras do banco).
 * @returns {{dados?: object, erro?: string}}
 */
export function validarProdutoEditor({ id, noEditor, tamanhos, acabamentos, livreAtivo, livreMinimo, livreMaximo }) {
  const limpar = (lista) => lista.map((o) => ({ nome: o.nome.trim().replace(/\s+/g, ' '), fator: numero(o.fator) })).filter((o) => o.nome || Number.isFinite(o.fator))
  const t = limpar(tamanhos)
  const a = limpar(acabamentos)
  let tamanhoLivre = null
  if (livreAtivo) {
    const minimo = numero(livreMinimo)
    const maximo = numero(livreMaximo)
    if (!(minimo >= LIMITE_LIVRE.minimo && maximo <= LIMITE_LIVRE.maximo && minimo <= maximo)) {
      return { erro: `Tamanho personalizado: mínimo e máximo entre ${LIMITE_LIVRE.minimo} e ${LIMITE_LIVRE.maximo} cm, com o mínimo menor que o máximo.` }
    }
    tamanhoLivre = { minimo, maximo }
  }
  for (const [lista, rotulo] of [[t, 'tamanho'], [a, 'material']]) {
    if (lista.length > MAX_OPCOES) return { erro: `No máximo ${MAX_OPCOES} opções de ${rotulo}.` }
    const ruim = lista.find((o) => o.nome.length < 1 || o.nome.length > 40 || !(o.fator >= 0.01 && o.fator <= 999))
    if (ruim) return { erro: `Confira o ${rotulo} "${ruim.nome || 'sem nome'}": nome de 1 a 40 letras e multiplicador entre 0,01 e 999.` }
    if (lista.some((o) => /^Personalizado:/i.test(o.nome))) return { erro: '"Personalizado" é reservado para o tamanho livre.' }
    if (new Set(lista.map((o) => o.nome.toLowerCase())).size !== lista.length) return { erro: `Há ${rotulo}s com o mesmo nome.` }
  }
  if (!a.length) return { erro: 'Cadastre pelo menos um material.' }
  if (!t.length && !tamanhoLivre) return { erro: 'Cadastre um tamanho ou ligue o tamanho personalizado.' }
  return { dados: { id, noEditor: Boolean(noEditor), tamanhos: t, acabamentos: a, tamanhoLivre } }
}
