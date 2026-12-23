// Categorias, menu de categorias, filtros, busca e grade de produtos.
import { porId, escaparHtml } from '../utils/html.js'
import { urlPublica } from '../utils/caminhos.js'
import { plural } from '../utils/formato.js'
import { valorOuCombinar } from './precos-visiveis.js'
import { filtrarProdutos } from '../servicos/catalogo.js'
import { icone } from './icones.js'

/** aoFavoritar(produtoId, favoritar): chamado pelo coração do cartão (o main.js decide se precisa de login). */
export function criarVitrine({ categorias, produtos, aoFavoritar }) {
  const estado = { categoria: 'todos', busca: '' }
  let favoritos = new Set()
  const nomeCategoria = (id) => categorias.find((c) => c.id === id)?.nome ?? ''

  porId('gradeCategorias').innerHTML = categorias.map((c) => `
    <button type="button" class="cartao-categoria" data-categoria="${escaparHtml(c.id)}" aria-pressed="false">
      <img src="${urlPublica(c.imagem)}" alt="" loading="lazy" width="200" height="150">
      ${escaparHtml(c.nomeLongo)}
    </button>`).join('')

  porId('megamenu').innerHTML = [{ id: 'todos', nomeLongo: 'Todos os produtos', imagem: 'img/marca/icone-192.png' }, ...categorias]
    .map((c) => `<button type="button" data-categoria="${escaparHtml(c.id)}">
      <img src="${urlPublica(c.imagem)}" alt="" loading="lazy" width="44" height="44">${escaparHtml(c.nomeLongo)}</button>`).join('')

  porId('filtros').innerHTML = [{ id: 'todos', nome: 'Todos' }, ...categorias].map((c) => `
    <button type="button" class="filtro" data-categoria="${escaparHtml(c.id)}" aria-pressed="false">${escaparHtml(c.nome)}</button>`).join('')

  porId('ordem').addEventListener('change', desenhar)
  porId('gradeProdutos').addEventListener('click', (e) => {
    const botao = e.target.closest('[data-favorito]')
    if (botao) aoFavoritar?.(botao.dataset.favorito, botao.getAttribute('aria-pressed') !== 'true')
  })

  function cartaoProduto(p) {
    return `
      <article class="produto">
        <button type="button" class="botao-favorito" data-favorito="${escaparHtml(p.id)}" aria-pressed="${favoritos.has(p.id)}" aria-label="Favoritar ${escaparHtml(p.nome)}">${icone('heart')}</button>
        <img class="produto-imagem" src="${urlPublica(p.imagem)}" alt="${escaparHtml(p.nome)}" loading="lazy" width="320" height="240">
        <div class="produto-info">
          <span class="produto-categoria">${escaparHtml(nomeCategoria(p.categoria))}</span>
          <h3>${escaparHtml(p.nome)}</h3>
          <p class="produto-descricao">${escaparHtml(p.descricao)}</p>
          <span class="preco-rotulo so-com-preco">A partir de</span>
          <div class="preco">${valorOuCombinar(p.precoBase)}</div>
          <div class="unidade">${escaparHtml(p.unidade)}</div>
          <button type="button" class="btn" data-produto="${escaparHtml(p.id)}">Personalizar ${icone('chevron-right', 'icone icone-p')}</button>
        </div>
      </article>`
  }

  function desenhar() {
    const lista = filtrarProdutos(produtos, { ...estado, ordem: porId('ordem').value })
    porId('tituloCatalogo').textContent = estado.busca
      ? 'Resultados da busca'
      : estado.categoria === 'todos' ? 'Produtos em destaque' : nomeCategoria(estado.categoria)
    porId('totalResultados').textContent = plural(lista.length, 'produto')
    porId('gradeProdutos').innerHTML = lista.length
      ? lista.map(cartaoProduto).join('')
      : `<div class="estado-vazio">Nenhum produto encontrado para essa busca.<br><br>
           <a href="#servicos" class="btn-texto">Veja os serviços sob medida ${icone('arrow-up-right', 'icone icone-p')}</a></div>`
    document.querySelectorAll('.filtro, .cartao-categoria').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.categoria === estado.categoria)))
  }

  const irParaCatalogo = () => porId('catalogo').scrollIntoView({ behavior: 'smooth' })

  desenhar()

  return {
    marcarFavoritos(ids) {
      favoritos = new Set(ids)
      document.querySelectorAll('[data-favorito]').forEach((b) => b.setAttribute('aria-pressed', String(favoritos.has(b.dataset.favorito))))
    },
    filtrar(categoria) {
      estado.categoria = categoria
      estado.busca = ''
      porId('campoBusca').value = ''
      desenhar()
      irParaCatalogo()
    },
    buscar(texto) {
      estado.categoria = 'todos'
      estado.busca = texto
      desenhar()
      irParaCatalogo()
    },
  }
}
