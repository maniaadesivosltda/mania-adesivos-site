// Categorias, filtros, busca e grade de produtos.
import { porId, escaparHtml } from '../utils/html.js'
import { urlPublica } from '../utils/caminhos.js'
import { dinheiro, plural } from '../utils/formato.js'
import { filtrarProdutos } from '../servicos/catalogo.js'

export function criarVitrine({ categorias, produtos }) {
  const estado = { categoria: 'todos', busca: '' }
  const nomeCategoria = (id) => categorias.find((c) => c.id === id)?.nome ?? ''

  porId('gradeCategorias').innerHTML = categorias.map((c) => `
    <button type="button" class="cartao-categoria" data-categoria="${escaparHtml(c.id)}" aria-pressed="false">
      <img src="${urlPublica(c.imagem)}" alt="" loading="lazy" width="200" height="102">
      <b>${escaparHtml(c.nomeLongo)}</b>
    </button>`).join('')

  porId('filtros').innerHTML = [{ id: 'todos', nome: 'Todos' }, ...categorias].map((c) => `
    <button type="button" class="filtro" data-categoria="${escaparHtml(c.id)}" aria-pressed="false">${escaparHtml(c.nome)}</button>`).join('')

  porId('ordem').addEventListener('change', desenhar)

  function cartaoProduto(p) {
    return `
      <article class="produto">
        <img class="produto-imagem" src="${urlPublica(p.imagem)}" alt="${escaparHtml(p.nome)}" loading="lazy" width="300" height="205">
        <div class="produto-info">
          <span class="produto-categoria">${escaparHtml(nomeCategoria(p.categoria))}</span>
          <h3>${escaparHtml(p.nome)}</h3>
          <p class="produto-descricao">${escaparHtml(p.descricao)}</p>
          <span class="preco-rotulo">A partir de</span>
          <div class="preco">${dinheiro(p.precoBase)}</div>
          <div class="unidade">${escaparHtml(p.unidade)}</div>
          <button type="button" class="btn" data-produto="${escaparHtml(p.id)}">Personalizar e comprar <span aria-hidden="true">›</span></button>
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
      : `<div class="estado-vazio">Nenhum produto encontrado. Tente outra busca ou outra categoria.<br>
           <a href="#servicos" class="btn-texto">Veja também os serviços sob medida ↗</a></div>`
    document.querySelectorAll('[data-categoria]').forEach((b) => {
      if (b.matches('.filtro, .cartao-categoria')) b.setAttribute('aria-pressed', String(b.dataset.categoria === estado.categoria))
    })
  }

  const irParaCatalogo = () => porId('catalogo').scrollIntoView({ behavior: 'smooth' })

  desenhar()

  return {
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
