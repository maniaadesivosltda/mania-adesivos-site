// Animações da página inicial (estilos em estilos/animacoes.css):
// - primeira visita ou ao recarregar a página (F5 / Ctrl+Shift+R): abertura rápida com a logo e a página
//   "se montando" peça por peça (pouco mais de 1 s, para não atrapalhar);
// - sempre: seções e cartões aparecem ao rolar a página.
// Quem prefere menos movimento (configuração do sistema) vê tudo parado.
import { urlPublica } from '../utils/caminhos.js'

const CHAVE_VISITOU = 'mania-ja-visitou'
const DURACAO_MONTAGEM_MS = 1500

// O que aparece ao rolar: títulos e blocos, e grades cujos itens entram um depois do outro.
const BLOCOS = '.titulo-secao, .faixa-editor, .faixa-3d, .sobre, .contato, .rodape-principal > *'
const GRADES = '.categorias, .produtos, .servicos, .portfolio, .equipe, .depoimentos'

const reduzirMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** O navegador não diferencia F5 de Ctrl+Shift+R: os dois contam como "recarregar". */
const recarregou = () => performance.getEntriesByType('navigation')[0]?.type === 'reload'

function deveMontar() {
  try {
    const primeira = !localStorage.getItem(CHAVE_VISITOU)
    localStorage.setItem(CHAVE_VISITOU, '1')
    return primeira || recarregou()
  } catch {
    return recarregou()
  }
}

function montarPagina() {
  const abertura = document.createElement('div')
  abertura.className = 'abertura'
  abertura.setAttribute('aria-hidden', 'true')
  abertura.innerHTML = `<img src="${urlPublica('img/marca/logo-transparente.webp')}" alt="" width="645" height="406"><span></span>`
  document.body.prepend(abertura)
  document.body.classList.add('montando')
  setTimeout(() => {
    document.body.classList.remove('montando')
    abertura.remove()
  }, DURACAO_MONTAGEM_MS)
}

function revelarAoRolar() {
  const observador = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (!e.isIntersecting) continue
      e.target.classList.add('visivel')
      observador.unobserve(e.target)
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 })
  document.querySelectorAll(BLOCOS).forEach((el) => { el.classList.add('revelar'); observador.observe(el) })
  document.querySelectorAll(GRADES).forEach((el) => { el.classList.add('revelar-grade'); observador.observe(el) })
}

export function iniciarAnimacoes() {
  if (reduzirMovimento()) return
  if (deveMontar()) montarPagina()
  revelarAoRolar()
}
