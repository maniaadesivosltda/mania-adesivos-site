import { test } from 'node:test'
import assert from 'node:assert/strict'
import { estaAberto, proximaAbertura, textoVolta, semanaDeAtendimento, momentoFechado } from '../src/servicos/horario.js'

const horario = { fuso: 'America/Sao_Paulo', dias: { 1: [9, 18], 2: [9, 18], 3: [9, 18], 4: [9, 18], 5: [9, 18] } }
// Horários de Brasília (UTC−3). 23/12/2026 é quarta-feira.
const em = (texto) => new Date(`${texto}-03:00`)

test('aberto em dia útil dentro do horário', () => {
  assert.equal(estaAberto(em('2026-12-23T10:00:00'), horario), true)
  assert.equal(estaAberto(em('2026-12-23T17:59:00'), horario), true)
})

test('fechado antes, depois e no fim de semana', () => {
  assert.equal(estaAberto(em('2026-12-23T08:59:00'), horario), false)
  assert.equal(estaAberto(em('2026-12-23T18:00:00'), horario), false)
  assert.equal(estaAberto(em('2026-12-26T11:00:00'), horario), false) // sábado
})

test('motivo de estar fechado: noite, cedo ou folga', () => {
  assert.equal(momentoFechado(em('2026-12-23T10:00:00'), horario), null)
  assert.equal(momentoFechado(em('2026-12-23T08:24:00'), horario), 'cedo')
  assert.equal(momentoFechado(em('2026-12-23T04:30:00'), horario), 'noite') // madrugada
  assert.equal(momentoFechado(em('2026-12-23T18:00:00'), horario), 'noite')
  assert.equal(momentoFechado(em('2026-12-26T11:00:00'), horario), 'folga') // sábado de dia
  assert.equal(momentoFechado(em('2026-12-26T21:00:00'), horario), 'noite') // sábado à noite
})

test('volta hoje, amanhã ou na segunda', () => {
  assert.equal(textoVolta(em('2026-12-23T07:00:00'), horario), 'hoje às 9h')
  assert.equal(textoVolta(em('2026-12-21T20:00:00'), horario), 'amanhã (terça-feira) às 9h') // segunda à noite
  assert.equal(textoVolta(em('2026-12-25T19:00:00'), horario), 'segunda-feira às 9h') // sexta à noite
  assert.equal(textoVolta(em('2026-12-27T10:00:00'), horario), 'amanhã (segunda-feira) às 9h') // domingo
  assert.equal(textoVolta(em('2026-12-26T10:00:00'), horario), 'segunda-feira às 9h') // sábado
})

test('usa o fuso da loja, não o do aparelho', () => {
  // 13h UTC = 10h em Brasília: aberto
  assert.equal(estaAberto(new Date('2026-12-23T13:00:00Z'), horario), true)
  assert.deepEqual(proximaAbertura(new Date('2026-12-23T22:00:00Z'), horario), { emDias: 1, dia: 4, hora: 9 })
})

test('semana de atendimento começa na segunda e marca o dia de hoje', () => {
  const semana = semanaDeAtendimento(new Date('2026-12-23T15:00:00Z'), horario) // quarta-feira
  assert.equal(semana[0].nome, 'segunda-feira')
  assert.equal(semana[0].faixa, '9h às 18h')
  assert.equal(semana[6].nome, 'domingo')
  assert.equal(semana[6].faixa, null)
  assert.deepEqual(semana.filter((d) => d.hoje).map((d) => d.nome), ['quarta-feira'])
})
