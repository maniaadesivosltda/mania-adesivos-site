// Janela do carrinho e resumo no cabeçalho.
import { porId, escaparHtml } from '../utils/html.js'
import { urlPublica } from '../utils/caminhos.js'
import { totalItem } from '../servicos/precos.js'
import { abrirDialogo } from './dialogos.js'
import { icone } from './icones.js'
import { precosVisiveis, valorOuCombinar } from './precos-visiveis.js'

export function criarDialogoCarrinho({ carrinho, buscarProduto, aoFinalizar }) {
  let confirmando = null // índice do item com a pergunta "Remover?" aberta

  function atualizarCabecalho() {
    const n = carrinho.totalItens()
    porId('contadorCarrinho').textContent = n
    porId('totalCabecalho').textContent = precosVisiveis() ? valorOuCombinar(carrinho.subtotal()) : `${n} ${n === 1 ? 'item' : 'itens'}`
  }

  const confirmacao = (i) => `
    <div class="confirmar-remocao" role="group" aria-label="Confirmar remoção">
      <span>Remover este item?</span>
      <button type="button" class="btn" data-confirmar-remover="${i}">${icone('trash-2', 'icone icone-p')}Remover</button>
      <button type="button" class="btn btn-claro" data-cancelar-remover>Cancelar</button>
    </div>`

  function desenhar() {
    const itens = carrinho.itens()
    if (confirmando != null && !itens[confirmando]) confirmando = null
    porId('rodapeCarrinho').classList.toggle('oculto', !itens.length)
    if (!itens.length) {
      porId('itensCarrinho').innerHTML = `<div class="estado-vazio">${icone('shopping-cart', 'icone icone-g')}<br>Seu carrinho está vazio.<br>
        <button type="button" class="btn btn-claro" data-fechar style="margin-top:16px">Ver produtos</button></div>`
      return
    }
    porId('itensCarrinho').innerHTML = itens.map((item, i) => {
      const produto = buscarProduto(item.produtoId)
      const ultima = item.quantidade === 1
      return `
        <div class="item-carrinho${confirmando === i ? ' removendo' : ''}">
          ${item.previa
            ? `<img class="previa-arte" src="${item.previa}" alt="Prévia da arte" width="72" height="72">`
            : `<img src="${urlPublica(produto.imagem)}" alt="" width="72" height="72">`}
          <div>
            <h3>${escaparHtml(produto.nome)}</h3>
            <small>${escaparHtml(item.tamanho)} • ${escaparHtml(item.acabamento)}</small>
            <small>${escaparHtml(item.arte)}${item.arquivo ? ' • ' + escaparHtml(item.arquivo) : ''}</small>
            ${item.taxaArte && precosVisiveis() ? `<small>Taxa da plataforma: ${valorOuCombinar(item.taxaArte)}</small>` : ''}
            <div class="quantidade">
              <button type="button" data-item="${i}" data-delta="-1" class="${ultima ? 'remover-ultimo' : ''}"
                aria-label="${ultima ? 'Remover item' : 'Diminuir quantidade'}">${icone(ultima ? 'trash-2' : 'minus', 'icone icone-p')}</button>
              <b aria-label="Quantidade">${item.quantidade}</b>
              <button type="button" data-item="${i}" data-delta="1" aria-label="Aumentar quantidade">${icone('plus', 'icone icone-p')}</button>
            </div>
          </div>
          <div class="preco-item">
            <b>${valorOuCombinar(totalItem(item))}</b>
            <button type="button" data-remover="${i}">${icone('trash-2', 'icone icone-p')}Remover</button>
          </div>
          ${confirmando === i ? confirmacao(i) : ''}
        </div>`
    }).join('')
    porId('linhaSubtotal').classList.toggle('oculto', !precosVisiveis())
    porId('subtotalCarrinho').textContent = valorOuCombinar(carrinho.subtotal())
    porId('notaACombinar').classList.toggle('oculto', !(precosVisiveis() && carrinho.temItemACombinar()))
  }

  function perguntar(i) {
    confirmando = i
    desenhar()
    porId('itensCarrinho').querySelector('[data-confirmar-remover]')?.focus()
  }

  porId('itensCarrinho').addEventListener('click', (e) => {
    const alterar = e.target.closest('[data-delta]')
    const remover = e.target.closest('[data-remover]')
    const confirmar = e.target.closest('[data-confirmar-remover]')
    if (alterar) {
      const i = Number(alterar.dataset.item)
      const item = carrinho.itens()[i]
      // No "–" com uma unidade só, pergunta antes de tirar o item.
      if (Number(alterar.dataset.delta) < 0 && item?.quantidade === 1) return perguntar(i)
      carrinho.alterarQuantidade(i, Number(alterar.dataset.delta))
    }
    if (remover) perguntar(Number(remover.dataset.remover))
    if (confirmar) { confirmando = null; carrinho.remover(Number(confirmar.dataset.confirmarRemover)) }
    if (e.target.closest('[data-cancelar-remover]')) { confirmando = null; desenhar() }
  })
  porId('botaoFinalizar').addEventListener('click', aoFinalizar)

  carrinho.aoMudar(() => { atualizarCabecalho(); desenhar() })
  atualizarCabecalho()

  return {
    abrir() {
      confirmando = null
      desenhar()
      abrirDialogo('dialogoCarrinho')
    },
    /** Redesenha depois de mudar a exibição de preços. */
    atualizar() { atualizarCabecalho(); desenhar() },
  }
}
