import { test } from 'node:test'
import assert from 'node:assert/strict'
import { removerFundoLiso } from '../src/editor/imagem.js'

/** Imagem 6×6 branca com um quadrado vermelho no meio e um "furo" branco dentro dele. */
function imagem() {
  const width = 6
  const height = 6
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const dentro = x >= 1 && x <= 4 && y >= 1 && y <= 4
      const furo = x === 2 && y === 2
      ;[data[i], data[i + 1], data[i + 2], data[i + 3]] = dentro && !furo ? [227, 17, 27, 255] : [255, 255, 255, 255]
    }
  }
  return { width, height, data }
}
const alfa = (d, x, y) => d.data[(y * d.width + x) * 4 + 3]

test('imagem: fundo liso some a partir das bordas, sem apagar o branco de dentro', () => {
  const d = imagem()
  assert.equal(removerFundoLiso(d, 10), 20) // 6×6 menos o quadrado 4×4
  assert.equal(alfa(d, 0, 0), 0)
  assert.equal(alfa(d, 1, 1), 255)
  assert.equal(alfa(d, 2, 2), 255) // branco cercado pelo vermelho fica
})

test('imagem: a tolerância decide se cores parecidas com o fundo também saem', () => {
  const cinza = () => {
    const d = imagem()
    for (let i = 0; i < d.data.length; i += 4) if (d.data[i] === 227) d.data.set([240, 240, 240, 255], i)
    return d
  }
  assert.equal(removerFundoLiso(cinza(), 1), 20)
  assert.equal(removerFundoLiso(cinza(), 10), 36)
})
