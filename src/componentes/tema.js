// Tema claro (padrão) ou escuro. A escolha fica no navegador e é aplicada no <head> de cada página antes
// da primeira pintura (atributo data-tema no <html>); as cores do escuro ficam em estilos/tokens.css.
// Os botões são os elementos [data-alternar-tema] de cada página.
import { icone } from './icones.js'

const CHAVE = 'mania-tema' // a mesma usada no script do <head>

const raiz = document.documentElement
const escuro = () => raiz.dataset.tema === 'escuro'

function desenhar(botao) {
  const proximo = escuro() ? 'claro' : 'escuro'
  botao.innerHTML = `${icone(escuro() ? 'sun' : 'moon', 'icone icone-p')}<span>Tema ${proximo}</span>`
  botao.setAttribute('aria-label', `Usar tema ${proximo}`)
  botao.setAttribute('aria-pressed', String(escuro()))
}

function alternar() {
  if (escuro()) delete raiz.dataset.tema
  else raiz.dataset.tema = 'escuro'
  try { localStorage.setItem(CHAVE, escuro() ? 'escuro' : 'claro') } catch { /* sem armazenamento: vale só nesta página */ }
  document.querySelectorAll('[data-alternar-tema]').forEach(desenhar)
}

document.querySelectorAll('[data-alternar-tema]').forEach((botao) => {
  desenhar(botao)
  botao.addEventListener('click', alternar)
})
