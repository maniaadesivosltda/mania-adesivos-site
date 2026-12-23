// Mensagem curta no canto da tela (ex.: "Produto adicionado").
import { porId } from '../utils/html.js'
import { icone } from './icones.js'

const DURACAO_MS = 2500
let temporizador

export function mostrarAviso(texto) {
  const el = porId('aviso')
  el.innerHTML = icone('check')
  el.append(texto)
  el.classList.remove('oculto')
  clearTimeout(temporizador)
  temporizador = setTimeout(() => el.classList.add('oculto'), DURACAO_MS)
}
