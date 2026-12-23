// Seções de conteúdo: serviços sob medida e portfólio.
import { porId, escaparHtml } from '../utils/html.js'
import { urlPublica } from '../utils/caminhos.js'
import { icone } from './icones.js'

export function desenharServicos(servicos) {
  porId('gradeServicos').innerHTML = servicos.map((s) => `
    <article class="servico">
      <img src="${urlPublica(s.imagem)}" alt="Imagem ilustrativa: ${escaparHtml(s.titulo)}" loading="lazy" width="400" height="250">
      <div class="servico-info">
        <h3>${escaparHtml(s.titulo)}</h3>
        <p>${escaparHtml(s.descricao)}</p>
        <button type="button" class="btn btn-claro" data-orcamento="${escaparHtml(s.titulo)}">Solicitar orçamento ${icone('arrow-up-right', 'icone icone-p')}</button>
      </div>
    </article>`).join('')
}

export function desenharPortfolio(trabalhos) {
  porId('gradePortfolio').innerHTML = trabalhos.map((t) => `
    <button type="button" data-orcamento="${escaparHtml(t.servico)}" aria-label="${escaparHtml(t.titulo)}: pedir orçamento parecido">
      <img src="${urlPublica(t.imagem)}" alt="" loading="lazy" width="420" height="315">
      <span>${escaparHtml(t.titulo)} ${icone('arrow-up-right')}</span>
    </button>`).join('')
}
