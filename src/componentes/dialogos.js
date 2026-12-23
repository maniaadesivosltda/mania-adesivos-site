// Comportamento comum das janelas <dialog>: abrir uma por vez, travar a rolagem, fechar pelo fundo ou por [data-fechar].
import { porId } from '../utils/html.js'

export function abrirDialogo(id) {
  document.querySelectorAll('dialog[open]').forEach((d) => d.close())
  porId(id).showModal()
  document.body.classList.add('travado')
}

export function configurarDialogos() {
  document.querySelectorAll('dialog').forEach((dialogo) => {
    dialogo.addEventListener('close', () => {
      if (!document.querySelector('dialog[open]')) document.body.classList.remove('travado')
    })
    dialogo.addEventListener('click', (e) => {
      if (e.target.closest('[data-fechar]')) return dialogo.close()
      if (e.target !== dialogo) return
      const r = dialogo.getBoundingClientRect()
      const fora = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
      if (fora) dialogo.close()
    })
  })
}
