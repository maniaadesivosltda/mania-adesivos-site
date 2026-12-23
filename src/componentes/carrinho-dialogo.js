// Janela do carrinho e resumo no cabeçalho.
import { porId, escaparHtml } from '../utils/html.js'
import { urlPublica } from '../utils/caminhos.js'
import { dinheiro } from '../utils/formato.js'
import { abrirDialogo } from './dialogos.js'

export function criarDialogoCarrinho({ carrinho, buscarProduto, aoFinalizar }) {
  function atualizarCabecalho() {
    porId('contadorCarrinho').textContent = carrinho.totalItens()
    porId('totalCabecalho').textContent = dinheiro(carrinho.subtotal())
  }

  function desenhar() {
    const itens = carrinho.itens()
    porId('rodapeCarrinho').classList.toggle('oculto', !itens.length)
    if (!itens.length) {
      porId('itensCarrinho').innerHTML = `<div class="estado-vazio">Seu carrinho está vazio.<br>
        <button type="button" class="btn btn-claro" data-fechar style="margin-top:15px">Explorar produtos</button></div>`
      return
    }
    porId('itensCarrinho').innerHTML = itens.map((item, i) => {
      const produto = buscarProduto(item.produtoId)
      return `
        <div class="item-carrinho">
          <img src="${urlPublica(produto.imagem)}" alt="" width="76" height="76">
          <div>
            <h3>${escaparHtml(produto.nome)}</h3>
            <small>${escaparHtml(item.tamanho)} • ${escaparHtml(item.acabamento)}</small>
            <small>${escaparHtml(item.arte)}${item.arquivo ? ' • ' + escaparHtml(item.arquivo) : ''}</small>
            <div class="quantidade">
              <button type="button" data-item="${i}" data-delta="-1" aria-label="Diminuir quantidade">−</button>
              <b aria-label="Quantidade">${item.quantidade}</b>
              <button type="button" data-item="${i}" data-delta="1" aria-label="Aumentar quantidade">+</button>
            </div>
          </div>
          <div class="preco-item">
            <b>${dinheiro(item.precoUnitario * item.quantidade)}</b>
            <button type="button" data-remover="${i}">Remover</button>
          </div>
        </div>`
    }).join('')
    porId('subtotalCarrinho').textContent = dinheiro(carrinho.subtotal())
  }

  porId('itensCarrinho').addEventListener('click', (e) => {
    const alterar = e.target.closest('[data-delta]')
    const remover = e.target.closest('[data-remover]')
    if (alterar) carrinho.alterarQuantidade(Number(alterar.dataset.item), Number(alterar.dataset.delta))
    if (remover) carrinho.remover(Number(remover.dataset.remover))
  })
  porId('botaoFinalizar').addEventListener('click', aoFinalizar)

  carrinho.aoMudar(() => { atualizarCabecalho(); desenhar() })
  atualizarCabecalho()

  return {
    abrir() {
      desenhar()
      abrirDialogo('dialogoCarrinho')
    },
  }
}
