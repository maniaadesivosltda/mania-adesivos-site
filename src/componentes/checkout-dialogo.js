// Checkout: registra o pedido no banco (quando existe), envia os arquivos e prepara a mensagem do WhatsApp.
// Sem pagamento on-line (ver docs/DECISIONS.md).
import { porId } from '../utils/html.js'
import { dinheiro } from '../utils/formato.js'
import { loja } from '../config/loja.js'
import { linkWhatsApp, mensagemPedido } from '../servicos/whatsapp.js'
import { registrarPedido, enviarArquivo } from '../servicos/pedidos.js'
import { bancoConfigurado } from '../servicos/supabase.js'
import { mensagemDeErro } from '../utils/erros.js'
import { abrirDialogo } from './dialogos.js'

export function criarDialogoCheckout({ carrinho, buscarProduto, obterArquivo }) {
  const form = porId('formCheckout')
  const botao = porId('botaoConfirmarPedido')

  function atualizar() {
    const entrega = form.entrega.value === 'entrega'
    porId('campoEndereco').classList.toggle('oculto', !entrega)
    form.endereco.required = entrega
    porId('subtotalCheckout').textContent = dinheiro(carrinho.subtotal())
  }
  form.addEventListener('change', atualizar)

  // Envia os arquivos escolhidos nesta visita; devolve os itens com o caminho salvo.
  async function enviarArquivos(itens) {
    let todosEnviados = true
    const resultado = []
    for (const item of itens) {
      const arquivo = item.arquivo ? obterArquivo(item.arquivo) : null
      if (item.arquivo && !arquivo) todosEnviados = false
      resultado.push({ ...item, caminho: arquivo ? await enviarArquivo(arquivo) : null })
    }
    return { itens: resultado, todosEnviados }
  }

  function mostrarSucesso({ numero, texto }) {
    form.classList.add('oculto')
    porId('sucessoCheckout').classList.remove('oculto')
    porId('numeroPedido').classList.toggle('oculto', !numero)
    porId('numeroPedido').textContent = numero ? `Pedido nº ${numero}` : ''
    porId('linkWhatsappPedido').href = linkWhatsApp(loja.whatsapp, texto)
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    porId('erroCheckout').textContent = ''
    botao.disabled = true
    const dados = Object.fromEntries(new FormData(form))
    const itens = carrinho.itens().map((i) => ({ ...i, nome: buscarProduto(i.produtoId).nome }))
    let numero = null
    let subtotal = carrinho.subtotal()
    let arquivosRecebidos = false
    try {
      if (bancoConfigurado) {
        const enviados = await enviarArquivos(itens)
        arquivosRecebidos = enviados.todosEnviados
        const registro = await registrarPedido(dados, enviados.itens.map((i) => ({
          produtoId: i.produtoId, tamanho: i.tamanho, acabamento: i.acabamento,
          arte: i.arte, arquivo: i.caminho, quantidade: i.quantidade,
        })))
        numero = registro.numero
        subtotal = Number(registro.subtotal)
      }
    } catch (erro) {
      porId('erroCheckout').textContent = mensagemDeErro(erro, 'Não foi possível registrar o pedido. Tente de novo ou envie pelo WhatsApp.')
      botao.disabled = false
      return
    }
    const texto = mensagemPedido({ itens, cliente: dados, subtotal, precosDemonstrativos: loja.precosDemonstrativos, numero, arquivosRecebidos })
    carrinho.limpar()
    botao.disabled = false
    mostrarSucesso({ numero, texto })
  })

  porId('voltarCarrinho').addEventListener('click', () => porId('dialogoCheckout').close())

  return {
    abrir() {
      if (!carrinho.totalItens()) return
      form.reset()
      porId('erroCheckout').textContent = ''
      form.classList.remove('oculto')
      porId('sucessoCheckout').classList.add('oculto')
      atualizar()
      abrirDialogo('dialogoCheckout')
    },
  }
}
