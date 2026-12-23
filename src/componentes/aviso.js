// Mensagem curta no canto da tela (ex.: "Produto adicionado").
import { porId } from '../utils/html.js'

const DURACAO_MS = 2500
let temporizador

export function mostrarAviso(texto) {
  const el = porId('aviso')
  el.textContent = texto
  el.classList.remove('oculto')
  clearTimeout(temporizador)
  temporizador = setTimeout(() => el.classList.add('oculto'), DURACAO_MS)
}
