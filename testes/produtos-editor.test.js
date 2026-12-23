import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validarProdutoEditor } from '../src/servicos/produtos-editor.js'

const base = {
  id: 'adesivos', noEditor: true, livreAtivo: false, livreMinimo: '2', livreMaximo: '100',
  tamanhos: [{ nome: ' 5 × 5 cm ', fator: '1' }, { nome: '10 × 10 cm', fator: '2,5' }],
  acabamentos: [{ nome: 'Vinil brilho', fator: '1' }],
}

test('produtos do editor: dados válidos viram números e nomes limpos', () => {
  const { dados, erro } = validarProdutoEditor({ ...base, livreAtivo: true, livreMinimo: '2', livreMaximo: '30,5' })
  assert.equal(erro, undefined)
  assert.deepEqual(dados.tamanhos, [{ nome: '5 × 5 cm', fator: 1 }, { nome: '10 × 10 cm', fator: 2.5 }])
  assert.deepEqual(dados.tamanhoLivre, { minimo: 2, maximo: 30.5 })
})

test('produtos do editor: regras iguais às do banco', () => {
  assert.match(validarProdutoEditor({ ...base, acabamentos: [] }).erro, /material/)
  assert.match(validarProdutoEditor({ ...base, tamanhos: [] }).erro, /tamanho personalizado/)
  assert.equal(validarProdutoEditor({ ...base, tamanhos: [], livreAtivo: true }).erro, undefined)
  assert.match(validarProdutoEditor({ ...base, tamanhos: [{ nome: 'A', fator: '1' }, { nome: 'a', fator: '2' }] }).erro, /mesmo nome/)
  assert.match(validarProdutoEditor({ ...base, tamanhos: [{ nome: 'Personalizado: 2 × 2 cm', fator: '1' }] }).erro, /reservado/)
  assert.match(validarProdutoEditor({ ...base, acabamentos: [{ nome: 'Vinil', fator: '0' }] }).erro, /multiplicador/)
  assert.match(validarProdutoEditor({ ...base, livreAtivo: true, livreMinimo: '50', livreMaximo: '10' }).erro, /mínimo menor/)
})
