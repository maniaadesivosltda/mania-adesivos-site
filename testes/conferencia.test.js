import { test } from 'node:test'
import assert from 'node:assert/strict'
import { problemasDaArte } from '../src/editor/conferencia.js'

const area = { larguraMm: 100, alturaMm: 50 }
const item = (extra) => ({ nome: 'Item', tipo: 'forma', caixa: { x: 10, y: 10, l: 20, a: 20 }, tracoMm: 0, ...extra })
const textos = (itens) => problemasDaArte(itens, area).map((p) => p.texto)

test('conferência: arte bem feita não tem avisos', () => {
  assert.deepEqual(textos([item(), item({ tipo: 'texto', fontePt: 12 }), item({ tipo: 'imagem', dpi: 300 })]), [])
})

test('conferência: fundo que passa do corte (sangria) não é problema; borda entre o corte e a margem é', () => {
  assert.deepEqual(textos([item({ caixa: { x: -2, y: -2, l: 104, a: 54 } })]), [])
  assert.match(textos([item({ caixa: { x: 0.5, y: 10, l: 20, a: 20 } })])[0], /margem de segurança/)
})

test('conferência: texto encostando na margem, pequeno demais, e item fora da arte', () => {
  assert.match(textos([item({ tipo: 'texto', fontePt: 12, caixa: { x: -2, y: 10, l: 20, a: 5 } })])[0], /margem/)
  assert.match(textos([item({ tipo: 'texto', fontePt: 4 })])[0], /muito pequeno/)
  assert.match(textos([item({ caixa: { x: 120, y: 10, l: 5, a: 5 } })])[0], /fora da arte/)
})

test('conferência: imagem com pouca resolução e contorno fino', () => {
  const [baixa, muitoBaixa] = problemasDaArte([item({ tipo: 'imagem', dpi: 120 }), item({ tipo: 'imagem', dpi: 60 })], area)
  assert.equal(baixa.nivel, 'aviso')
  assert.equal(muitoBaixa.nivel, 'erro')
  assert.match(textos([item({ tracoMm: 0.1 })])[0], /contorno muito fino/)
})
