// Horário de atendimento: se a Mania está aberta e quando volta. Sem DOM.
// Usa o fuso da loja (Brasília), não o do aparelho de quem acessa.
import { loja } from '../config/loja.js'

const NOMES_DIA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado']
const INDICE_DIA = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }

/** Dia da semana e hora (com fração) no fuso da loja. */
function agoraNaLoja(data, fuso) {
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: fuso, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(data).map((p) => [p.type, p.value]))
  return { dia: INDICE_DIA[partes.weekday], hora: Number(partes.hour) + Number(partes.minute) / 60 }
}

export function estaAberto(data = new Date(), horario = loja.horarioAtendimento) {
  const { dia, hora } = agoraNaLoja(data, horario.fuso)
  const faixa = horario.dias[dia]
  return Boolean(faixa) && hora >= faixa[0] && hora < faixa[1]
}

// Antes das 5h ainda é "noite" (lua); a partir das 18h também, mesmo em dia sem atendimento.
const MADRUGADA_ATE = 5
const NOITE_DESDE = 18

/** Por que está fechado: 'noite' (depois do expediente ou de madrugada), 'cedo' (ainda abre hoje)
 *  ou 'folga' (dia sem atendimento). null quando está aberto. */
export function momentoFechado(data = new Date(), horario = loja.horarioAtendimento) {
  if (estaAberto(data, horario)) return null
  const { dia, hora } = agoraNaLoja(data, horario.fuso)
  if (hora < MADRUGADA_ATE || hora >= NOITE_DESDE) return 'noite'
  const faixa = horario.dias[dia]
  if (!faixa) return 'folga'
  return hora < faixa[0] ? 'cedo' : 'noite'
}

/** Próxima abertura: { emDias (0 = hoje), dia (0–6), hora }. null se não houver dia de atendimento. */
export function proximaAbertura(data = new Date(), horario = loja.horarioAtendimento) {
  const agora = agoraNaLoja(data, horario.fuso)
  for (let emDias = 0; emDias <= 7; emDias++) {
    const dia = (agora.dia + emDias) % 7
    const faixa = horario.dias[dia]
    if (!faixa) continue
    if (emDias === 0 && agora.hora >= faixa[0]) continue
    return { emDias, dia, hora: faixa[0] }
  }
  return null
}

const textoHora = (hora) => `${Math.floor(hora)}h${hora % 1 ? String(Math.round((hora % 1) * 60)).padStart(2, '0') : ''}`

/** "hoje às 9h", "amanhã (terça-feira) às 9h" ou "segunda-feira às 9h". */
export function textoVolta(data = new Date(), horario = loja.horarioAtendimento) {
  const volta = proximaAbertura(data, horario)
  if (!volta) return 'no próximo dia útil'
  const quando = volta.emDias === 0 ? 'hoje' : volta.emDias === 1 ? `amanhã (${NOMES_DIA[volta.dia]})` : NOMES_DIA[volta.dia]
  return `${quando} às ${textoHora(volta.hora)}`
}

/** Semana para a janela de horários, de segunda a domingo: [{ dia, nome, faixa: "9h às 18h" | null, hoje }]. */
export function semanaDeAtendimento(data = new Date(), horario = loja.horarioAtendimento) {
  const hoje = agoraNaLoja(data, horario.fuso).dia
  return [1, 2, 3, 4, 5, 6, 0].map((dia) => {
    const faixa = horario.dias[dia]
    return { dia, nome: NOMES_DIA[dia], faixa: faixa ? `${textoHora(faixa[0])} às ${textoHora(faixa[1])}` : null, hoje: dia === hoje }
  })
}
