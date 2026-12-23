// Horário de atendimento na página: selo "Aberto agora / Fechado" no topo e a janela de
// "fora do horário" antes de finalizar o pedido ou pedir orçamento (uma vez por visita).
import { porId } from '../utils/html.js'
import { loja } from '../config/loja.js'
import { estaAberto, textoVolta } from '../servicos/horario.js'
import { icone } from './icones.js'
import { abrirDialogo } from './dialogos.js'

const CHAVE_VISTO = 'mania-aviso-horario-visto'

function desenharStatus() {
  const aberto = estaAberto()
  const status = porId('statusHorario')
  status.classList.toggle('aberto', aberto)
  status.classList.toggle('fechado', !aberto)
  status.innerHTML = aberto
    ? `<i aria-hidden="true"></i>Aberto agora · ${loja.horarioCurto}`
    : `${icone('moon', 'icone icone-p')}Fechado agora · voltamos ${textoVolta()}`
}

export function iniciarStatusHorario() {
  desenharStatus()
  setInterval(desenharStatus, 60_000)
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
  porId('voltaHorario').textContent = textoVolta()
  porId('horarioTexto').textContent = `Atendimento e produção: ${loja.horario.charAt(0).toLowerCase()}${loja.horario.slice(1)}.`
  continuar = acao
  abrirDialogo('dialogoHorario')
}

/** Frase para as telas de sucesso quando o pedido ou orçamento chega com a loja fechada. */
export const fraseForaDoHorario = () => (estaAberto() ? '' : `Recebemos fora do horário: a equipe responde ${textoVolta()}.`)
