// Medidas da arte no editor. Sem DOM (testado em testes/).
// A área de trabalho tem o tamanho final + sangria; a margem de segurança fica dentro do corte.

export const SANGRIA_MM = 2
export const MARGEM_SEGURANCA_MM = 2
/** Lado maior da área de trabalho, em unidades do editor (independe do tamanho real). */
export const LADO_MAIOR_UNIDADES = 1000

/** "60 × 90 cm" → { larguraMm: 600, alturaMm: 900 }. Devolve null para tamanhos sem medida ("1 m²", "Médio"). */
export function medidasDoTamanho(nome) {
  const m = String(nome ?? '').match(/(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|m)\b/i)
  if (!m) return null
  const fator = { mm: 1, cm: 10, m: 1000 }[m[3].toLowerCase()]
  const numero = (v) => Number(v.replace(',', '.')) * fator
  return { larguraMm: numero(m[1]), alturaMm: numero(m[2]) }
}

/** Produtos que dá para criar no editor: os que têm ao menos um tamanho com medida. */
export const produtosDoEditor = (produtos) =>
  produtos.filter((p) => p.tamanhos.some((t) => medidasDoTamanho(t.nome)))

/**
 * Converte o tamanho final em área de trabalho: total com sangria (mm) e escala em unidades por mm.
 * @returns {{ larguraMm, alturaMm, totalLarguraMm, totalAlturaMm, unidadesPorMm, largura, altura }}
 */
export function areaDeTrabalho({ larguraMm, alturaMm }) {
  const totalLarguraMm = larguraMm + 2 * SANGRIA_MM
  const totalAlturaMm = alturaMm + 2 * SANGRIA_MM
  const unidadesPorMm = LADO_MAIOR_UNIDADES / Math.max(totalLarguraMm, totalAlturaMm)
  return {
    larguraMm, alturaMm, totalLarguraMm, totalAlturaMm, unidadesPorMm,
    largura: Math.round(totalLarguraMm * unidadesPorMm),
    altura: Math.round(totalAlturaMm * unidadesPorMm),
  }
}
