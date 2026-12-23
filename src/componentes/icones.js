// Ícones: o sprite é inserido uma vez no <body>; o HTML e os componentes usam <svg><use href="#i-nome">.
import sprite from '../icones/sprite.svg?raw'
import { spriteOrcamento } from '../config/icones-orcamento.js'

export function inserirIcones() {
  document.body.insertAdjacentHTML('afterbegin', sprite + spriteOrcamento())
}

/** HTML de um ícone do sprite (decorativo: o texto ao lado ou o aria-label do botão descreve a ação). */
export const icone = (nome, classe = 'icone') =>
  `<svg class="${classe}" aria-hidden="true"><use href="#i-${nome}"></use></svg>`
