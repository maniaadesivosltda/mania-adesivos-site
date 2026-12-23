// Tema claro (padrão), escuro ou automático (segue o aparelho). A escolha fica no navegador e é aplicada
// no <head> de cada página antes da primeira pintura (atributo data-tema no <html>); as cores do escuro
// ficam em estilos/tokens.css. Os botões de alternar são os elementos [data-alternar-tema] de cada página;
// a escolha completa (com o automático) fica em Minha conta → Configurações.
import { icone } from './icones.js'

const CHAVE = 'mania-tema' // a mesma usada no script do <head>
export const TEMAS = { claro: 'Claro', escuro: 'Escuro', sistema: 'Automático' }

const raiz = document.documentElement
const escuro = () => raiz.dataset.tema === 'escuro'
const sistemaEscuro = matchMedia('(prefers-color-scheme: dark)')

/** 'claro' | 'escuro' | 'sistema' */
export function temaEscolhido() {
  try { return TEMAS[localStorage.getItem(CHAVE)] ? localStorage.getItem(CHAVE) : 'claro' } catch { return 'claro' }
}

function aplicar(modo) {
  const usarEscuro = modo === 'escuro' || (modo === 'sistema' && sistemaEscuro.matches)
  if (usarEscuro) raiz.dataset.tema = 'escuro'
  else delete raiz.dataset.tema
  document.querySelectorAll('[data-alternar-tema]').forEach(desenhar)
}

export function definirTema(modo) {
  try { localStorage.setItem(CHAVE, modo) } catch { /* sem armazenamento: vale só nesta página */ }
  aplicar(modo)
  document.dispatchEvent(new CustomEvent('tema-mudou', { detail: modo }))
}

function desenhar(botao) {
  const proximo = escuro() ? 'claro' : 'escuro'
  botao.innerHTML = `${icone(escuro() ? 'sun' : 'moon', 'icone icone-p')}<span>Tema ${proximo}</span>`
  botao.setAttribute('aria-label', `Usar tema ${proximo}`)
  botao.setAttribute('aria-pressed', String(escuro()))
}

sistemaEscuro.addEventListener('change', () => { if (temaEscolhido() === 'sistema') aplicar('sistema') })
// Outra aba trocou o tema: acompanha.
addEventListener('storage', (e) => { if (e.key === CHAVE) aplicar(temaEscolhido()) })

document.querySelectorAll('[data-alternar-tema]').forEach((botao) => {
  desenhar(botao)
  botao.addEventListener('click', () => definirTema(escuro() ? 'claro' : 'escuro'))
})
