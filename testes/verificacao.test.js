import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  REENVIO_SEGUNDOS, LIMITE_TENTATIVAS, limparCodigo, codigoCompleto, segundosParaReenviar, tentativasRestantes,
} from '../src/servicos/verificacao.js'

test('código aceita só 6 dígitos, mesmo colado com espaços', () => {
  assert.equal(limparCodigo(' 64 49-12 '), '644912')
  assert.equal(limparCodigo('1234567'), '123456')
  assert.equal(codigoCompleto('644 912'), true)
  assert.equal(codigoCompleto('64491'), false)
})

test('reenvio só depois de 30 segundos', () => {
  const enviado = 1_000_000
  assert.equal(REENVIO_SEGUNDOS, 30)
  assert.equal(segundosParaReenviar(enviado, enviado), 30)
  assert.equal(segundosParaReenviar(enviado, enviado + 10_500), 20)
  assert.equal(segundosParaReenviar(enviado, enviado + 30_000), 0)
  assert.equal(segundosParaReenviar(0, enviado), 0) // nunca enviou: pode pedir
})

test('limite de tentativas por código', () => {
  assert.equal(tentativasRestantes(0), LIMITE_TENTATIVAS)
  assert.equal(tentativasRestantes(4), 1)
  assert.equal(tentativasRestantes(LIMITE_TENTATIVAS), 0)
  assert.equal(tentativasRestantes(9), 0)
})
