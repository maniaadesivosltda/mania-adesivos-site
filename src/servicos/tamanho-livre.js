// Tamanho personalizado ("Personalizado: 25 × 40 cm") nos produtos que permitem (limites no painel).
// O preço desse tamanho fica "a combinar": a equipe confirma pelo WhatsApp.

const PADRAO = /^Personalizado: (\d+(?:,\d)?) × (\d+(?:,\d)?) cm$/

const cm = (n) => String(Math.round(Number(n) * 10) / 10).replace('.', ',')

/** 25, 40 → "Personalizado: 25 × 40 cm" */
export const nomeTamanhoLivre = (largura, altura) => `Personalizado: ${cm(largura)} × ${cm(altura)} cm`

/** "Personalizado: 25 × 40 cm" → { largura: 25, altura: 40 } (cm) ou null. */
export function lerTamanhoLivre(nome) {
  const m = String(nome ?? '').match(PADRAO)
  if (!m) return null
  const n = (v) => Number(v.replace(',', '.'))
  return { largura: n(m[1]), altura: n(m[2]) }
}

/** O produto aceita este tamanho personalizado? (os dois lados entre o mínimo e o máximo, em cm) */
export function tamanhoLivreValido(produto, nome) {
  const limites = produto?.tamanhoLivre
  const t = lerTamanhoLivre(nome)
  if (!limites || !t) return false
  return [t.largura, t.altura].every((v) => v >= limites.minimo && v <= limites.maximo)
}
