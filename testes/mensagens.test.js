import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validarMensagem, contar, LIMITE_MENSAGEM } from '../src/servicos/mensagens.js'
import { quandoFoi } from '../src/servicos/notificacoes.js'

test('mensagem: tira espaços, recusa vazia e longa demais', () => {
  assert.deepEqual(validarMensagem('  oi  '), { texto: 'oi' })
  assert.ok(validarMensagem('   ').erro)
  assert.ok(validarMensagem(null).erro)
  assert.ok(validarMensagem('a'.repeat(LIMITE_MENSAGEM + 1)).erro)
  assert.equal(validarMensagem('a'.repeat(LIMITE_MENSAGEM)).texto.length, LIMITE_MENSAGEM)
})

test('mensagens não lidas: conta por pedido e por orçamento', () => {
  const total = contar([{ pedido_id: 'p1' }, { pedido_id: 'p1' }, { orcamento_id: 'o1' }])
  assert.deepEqual(total, { 'pedido:p1': 2, 'orcamento:o1': 1 })
})

test('notificação: quando foi', () => {
  const agora = new Date('2026-12-23T12:00:00Z')
  const antes = (min) => new Date(agora - min * 60000).toISOString()
  assert.equal(quandoFoi(antes(0), agora), 'agora')
  assert.equal(quandoFoi(antes(5), agora), 'há 5 min')
  assert.equal(quandoFoi(antes(150), agora), 'há 2 h')
  assert.equal(quandoFoi(antes(30 * 60), agora), 'ontem')
  assert.match(quandoFoi(antes(5 * 24 * 60), agora), /^\d{2}\/\d{2}$/)
})
