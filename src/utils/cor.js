// Conversões de cor para o seletor (sem DOM; testado em testes/).

const limitar = (n, min, max) => Math.min(max, Math.max(min, n))

/** "#e3111b" → { r: 227, g: 17, b: 27 }; null se inválido. Aceita "#abc". */
export function hexParaRgb(hex) {
  let h = String(hex ?? '').trim().replace(/^#/, '')
  if (/^[0-9a-f]{3}$/i.test(h)) h = [...h].map((c) => c + c).join('')
  if (!/^[0-9a-f]{6}$/i.test(h)) return null
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) }
}

export const rgbParaHex = ({ r, g, b }) =>
  `#${[r, g, b].map((v) => Math.round(limitar(Number(v) || 0, 0, 255)).toString(16).padStart(2, '0')).join('')}`

/** RGB (0–255) → HSV (h 0–360, s e v 0–1). */
export function rgbParaHsv({ r, g, b }) {
  const [R, G, B] = [r, g, b].map((v) => v / 255)
  const max = Math.max(R, G, B)
  const d = max - Math.min(R, G, B)
  let h = 0
  if (d) {
    if (max === R) h = ((G - B) / d) % 6
    else if (max === G) h = (B - R) / d + 2
    else h = (R - G) / d + 4
    h = (h * 60 + 360) % 360
  }
  return { h, s: max ? d / max : 0, v: max }
}

/** HSV → RGB (0–255, inteiros). */
export function hsvParaRgb({ h, s, v }) {
  const c = v * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = v - c
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255) }
}
