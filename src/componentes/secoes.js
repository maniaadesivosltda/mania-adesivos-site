// Seções de conteúdo: serviços sob medida e portfólio.
import { porId, escaparHtml } from '../utils/html.js'
import { urlPublica } from '../utils/caminhos.js'

export function desenharServicos(servicos) {
  porId('gradeServicos').innerHTML = servicos.map((s) => `
    <article class="servico">
      <img src="${urlPublica(s.imagem)}" alt="Imagem ilustrativa de ${escaparHtml(s.titulo)}" loading="lazy" width="400" height="185">
      <div class="servico-info">
        <h3>${escaparHtml(s.titulo)}</h3>
        <p>${escaparHtml(s.descricao)}</p>
        <button type="button" class="btn btn-claro" data-orcamento="${escaparHtml(s.titulo)}">Solicitar orçamento ↗</button>
      </div>
    </article>`).join('')
}

export function desenharPortfolio(trabalhos) {
  porId('gradePortfolio').innerHTML = trabalhos.map((t) => `
    <button type="button" data-orcamento="${escaparHtml(t.servico)}" aria-label="${escaparHtml(t.titulo)}: pedir orçamento parecido">
      <img src="${urlPublica(t.imagem)}" alt="" loading="lazy" width="400" height="190">
      <span>${escaparHtml(t.titulo)} ↗</span>
    </button>`).join('')
}
