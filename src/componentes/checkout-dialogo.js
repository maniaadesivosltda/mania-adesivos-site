// Checkout: coleta os dados do cliente e envia o pedido pelo WhatsApp.
// Não há pagamento on-line ainda (ver docs/DECISIONS.md).
import { porId } from '../utils/html.js'
import { dinheiro } from '../utils/formato.js'
import { loja } from '../config/loja.js'
import { linkWhatsApp, mensagemPedido } from '../servicos/whatsapp.js'
import { abrirDialogo } from './dialogos.js'

export function criarDialogoCheckout({ carrinho, buscarProduto }) {
  const form = porId('formCheckout')

  function atualizar() {
    const entrega = form.entrega.value === 'entrega'
    porId('campoEndereco').classList.toggle('oculto', !entrega)
    form.endereco.required = entrega
    porId('subtotalCheckout').textContent = dinheiro(carrinho.subtotal())
  }
  form.addEventListener('change', atualizar)

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const dados = Object.fromEntries(new FormData(form))
    const itens = carrinho.itens().map((i) => ({ ...i, nome: buscarProduto(i.produtoId).nome }))
    const texto = mensagemPedido({
      itens,
      cliente: dados,
      subtotal: carrinho.subtotal(),
      precosDemonstrativos: loja.precosDemonstrativos,
    })
    window.open(linkWhatsApp(loja.whatsapp, texto), '_blank', 'noopener')
    carrinho.limpar()
    form.classList.add('oculto')
    porId('sucessoCheckout').classList.remove('oculto')
  })

  porId('voltarCarrinho').addEventListener('click', () => porId('dialogoCheckout').close())

  return {
    abrir() {
      if (!carrinho.totalItens()) return
      form.reset()
      form.classList.remove('oculto')
      porId('sucessoCheckout').classList.add('oculto')
      atualizar()
      abrirDialogo('dialogoCheckout')
    },
  }
}
