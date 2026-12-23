import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dilatar, preencherFuros, tracarContornos, simplificar, contornoDaMascara } from '../src/editor/contorno-corte.js'

/** Máscara a partir de linhas de texto ('#' = preenchido). */
function mascara(linhas) {
  const largura = linhas[0].length
  const m = new Uint8Array(largura * linhas.length)
  linhas.forEach((l, y) => [...l].forEach((c, x) => { m[y * largura + x] = c === '#' ? 1 : 0 }))
  return { m, largura, altura: linhas.length }
}
const area = (pol) => Math.abs(pol.reduce((s, [x, y], i) => { const [a, b] = pol[(i + 1) % pol.length]; return s + x * b - a * y }, 0) / 2)

test('corte: quadrado vira um contorno fechado com a área certa', () => {
  const { m, largura, altura } = mascara(['......', '.####.', '.####.', '.####.', '.####.', '......'])
  const pols = tracarContornos(m, largura, altura)
  assert.equal(pols.length, 1)
  assert.ok(Math.abs(area(pols[0]) - 14) < 2.5, `área ${area(pols[0])}`) // 4×4 com cantos cortados ao meio
})

test('corte: furos são preenchidos e só fica o contorno de fora', () => {
  const { m, largura, altura } = mascara(['.......', '.#####.', '.#...#.', '.#...#.', '.#####.', '.......'])
  assert.equal(tracarContornos(m, largura, altura).length, 2) // borda de fora + furo
  const cheia = preencherFuros(m, largura, altura)
  assert.equal(cheia[3 * largura + 3], 1)
  assert.equal(tracarContornos(cheia, largura, altura).length, 1)
})

test('corte: peças separadas têm contornos separados; o afastamento junta as próximas', () => {
  const { m, largura, altura } = mascara(['..........', '.##....##.', '.##....##.', '..........', '..........'])
  assert.equal(tracarContornos(m, largura, altura).length, 2)
  const junta = dilatar(m, largura, altura, 3)
  assert.equal(tracarContornos(preencherFuros(junta, largura, altura), largura, altura).length, 1)
})

test('corte: afastamento aumenta a área e simplificação reduz pontos', () => {
  const linhas = Array.from({ length: 30 }, (_, y) => Array.from({ length: 30 }, (_, x) => (Math.hypot(x - 15, y - 15) < 8 ? '#' : '.')).join(''))
  const { m, largura, altura } = mascara(linhas)
  const [antes] = tracarContornos(m, largura, altura)
  const [depois] = tracarContornos(dilatar(m, largura, altura, 4), largura, altura)
  assert.ok(area(depois) > area(antes) * 1.5)
  assert.ok(simplificar(depois, 0.8).length < depois.length)
  const d = contornoDaMascara(m, largura, altura, { raio: 2 })
  assert.match(d, /^M [\d.]+ [\d.]+ C /)
  assert.match(d, /Z$/)
})
