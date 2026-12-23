// Horário de atendimento na página: selo "Aberto agora / Fechado" no topo e a janela de
// "fora do horário" antes de finalizar o pedido ou pedir orçamento (uma vez por visita).
import { porId, escaparHtml } from '../utils/html.js'
import { loja } from '../config/loja.js'
import { estaAberto, textoVolta, semanaDeAtendimento, momentoFechado } from '../servicos/horario.js'
import { linkWhatsApp } from '../servicos/whatsapp.js'
import { icone } from './icones.js'
import { abrirDialogo } from './dialogos.js'

const CHAVE_VISTO = 'mania-aviso-horario-visto'

// Ícone e título conforme o motivo de estar fechado: lua só à noite; de manhã ou na folga, relógio.
const MOMENTOS = {
  noite: { icone: 'moon', titulo: 'Já passou do horário de atendimento e produção' },
  cedo: { icone: 'clock', titulo: 'Ainda não começamos o atendimento de hoje' },
  folga: { icone: 'clock', titulo: 'Hoje não tem atendimento nem produção' },
}
const momentoAtual = () => MOMENTOS[momentoFechado()] ?? MOMENTOS.noite

function desenharStatus() {
  const aberto = estaAberto()
  const status = porId('statusHorario')
  status.classList.toggle('aberto', aberto)
  status.classList.toggle('fechado', !aberto)
  status.innerHTML = aberto
    ? `<i aria-hidden="true"></i>Aberto agora · ${loja.horarioCurto}`
    : `${icone(momentoAtual().icone, 'icone icone-p')}Fechado agora · voltamos ${textoVolta()}`
}

export function iniciarStatusHorario() {
  desenharStatus()
  setInterval(desenharStatus, 60_000)
  document.addEventListener('click', (e) => { if (e.target.closest('[data-ver-horarios]')) abrirHorarios() })
}

/** Janela com os horários da semana (hoje em destaque) e a nota de que às vezes a loja fica até mais tarde. */
function abrirHorarios() {
  const aberto = estaAberto()
  porId('statusHorarios').innerHTML = aberto
    ? '<span class="selo-aberto"><i aria-hidden="true"></i>Aberto agora</span>'
    : `<span class="selo-fechado">Fechado agora · voltamos ${escaparHtml(textoVolta())}</span>`
  porId('listaHorarios').innerHTML = semanaDeAtendimento().map((d) => `
    <li class="${d.hoje ? 'hoje' : ''}${d.faixa ? '' : ' folga'}">
      <span>${escaparHtml(d.nome.charAt(0).toUpperCase() + d.nome.slice(1))}${d.hoje ? ' <small>hoje</small>' : ''}</span>
      <b>${d.faixa ? escaparHtml(d.faixa) : 'Fechado'}</b>
    </li>`).join('')
  porId('notaHorarios').textContent = loja.notaHorario
  porId('whatsappHorarios').href = linkWhatsApp(loja.whatsapp, 'Olá, Mania Adesivos! Vocês estão atendendo agora? Queria passar aí.')
  abrirDialogo('dialogoHorarios')
}

let continuar = null
export function configurarAvisoHorario() {
  porId('continuarHorario').addEventListener('click', () => {
    const acao = continuar
    continuar = null
    porId('dialogoHorario').close()
    acao?.()
  })
}

/** Fora do horário, mostra a janela antes de seguir (uma vez por visita); dentro do horário segue direto. */
export function comAvisoHorario(acao) {
  let visto = false
  try { visto = sessionStorage.getItem(CHAVE_VISTO) === '1' } catch { /* sem armazenamento: mostra sempre */ }
  if (estaAberto() || visto) return acao()
  try { sessionStorage.setItem(CHAVE_VISTO, '1') } catch { /* segue sem lembrar */ }
  const momento = momentoFechado() ?? 'noite'
  const arte = porId('arteHorario')
  arte.className = `horario-arte ${momento}`
  arte.innerHTML = icone(MOMENTOS[momento].icone, 'icone')
  porId('tituloDialogoHorario').textContent = MOMENTOS[momento].titulo
  porId('voltaHorario').textContent = textoVolta()
  porId('horarioTexto').textContent = `Atendimento e produção: ${loja.horario.charAt(0).toLowerCase()}${loja.horario.slice(1)}.`
  continuar = acao
  abrirDialogo('dialogoHorario')
}

/** Frase para as telas de sucesso quando o pedido ou orçamento chega com a loja fechada. */
export const fraseForaDoHorario = () => (estaAberto() ? '' : `Recebemos fora do horário: a equipe responde ${textoVolta()}.`)
