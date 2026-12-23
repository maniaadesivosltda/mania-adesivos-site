// Exibir ou esconder os preços no site (configuração "exibir_precos", ligada no painel).
// Escondidos, os valores viram "A combinar" e a equipe passa o preço pelo WhatsApp.
import { dinheiro } from '../utils/formato.js'

let visiveis = true

export const precosVisiveis = () => visiveis

export function definirPrecosVisiveis(valor) {
  visiveis = valor !== false
  document.documentElement.classList.toggle('sem-precos', !visiveis)
}

/** Valor em reais, ou "A combinar" (preços escondidos ou item sem preço, ex.: tamanho personalizado). */
export const valorOuCombinar = (valor) => (visiveis && valor != null ? dinheiro(valor) : 'A combinar')
