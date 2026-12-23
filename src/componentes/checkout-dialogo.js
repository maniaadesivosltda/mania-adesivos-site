// Checkout: registra o pedido no banco (quando existe), envia os arquivos e prepara a mensagem do WhatsApp.
// Sem pagamento on-line (ver docs/DECISIONS.md).
import { porId } from '../utils/html.js'
import { valorOuCombinar, precosVisiveis } from './precos-visiveis.js'
import { loja } from '../config/loja.js'
import { linkWhatsApp, mensagemPedido } from '../servicos/whatsapp.js'
import { registrarPedido, enviarArquivo, registroDisponivel } from '../servicos/pedidos.js'
import { mensagemDeErro } from '../utils/erros.js'
import { abrirDialogo } from './dialogos.js'
import { fraseForaDoHorario } from './aviso-horario.js'
import { lerConfiguracoes } from '../servicos/configuracoes.js'

/** obterCliente: devolve { nome, telefone, endereco } de quem está logado (ou null), para preencher o formulário. */
export function criarDialogoCheckout({ carrinho, buscarProduto, obterArquivo, obterCliente = async () => null }) {
  const form = porId('formCheckout')
  const botao = porId('botaoConfirmarPedido')

  // Sem entrega por enquanto: a opção aparece desativada, com "em breve" (config/loja.js → entregaDisponivel).
  if (!loja.entregaDisponivel) {
    const opcao = porId('opcaoEntrega')
    opcao.classList.add('opcao-indisponivel')
    opcao.querySelector('input').disabled = true
    opcao.querySelector('small').textContent = 'Em breve. Por enquanto, os pedidos são retirados na loja.'
  }

  function atualizar() {
    const entrega = form.entrega.value === 'entrega'
    porId('campoEndereco').classList.toggle('oculto', !entrega)
    form.endereco.required = entrega
    porId('subtotalCheckout').textContent = valorOuCombinar(carrinho.subtotal())
  }
  form.addEventListener('change', atualizar)

  // Envia os arquivos escolhidos nesta visita; devolve os itens com o caminho salvo.
  async function enviarArquivos(itens) {
    let todosEnviados = true
    const resultado = []
    for (const item of itens) {
      if (item.caminho) { // já enviado antes (ex.: PDF do editor)
        resultado.push(item)
        continue
      }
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
    porId('foraHorarioPedido').textContent = fraseForaDoHorario()
    mostrarConviteGoogle()
  }

  // Convite discreto para avaliar no Google, sem mostrar a nota da loja (o painel liga e desliga).
  async function mostrarConviteGoogle() {
    const convite = porId('conviteGoogle')
    convite.classList.add('oculto')
    const { pedir_avaliacao_google: pedir } = await lerConfiguracoes().catch(() => ({}))
    if (!pedir || !loja.avaliarGoogle) return
    convite.href = loja.avaliarGoogle
    convite.classList.remove('oculto')
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    porId('erroCheckout').textContent = ''
    botao.disabled = true
    const dados = Object.fromEntries(new FormData(form))
    if (dados.entrega !== 'entrega') dados.endereco = '' // retirada: o endereço preenchido da conta não vai para o pedido
    const itens = carrinho.itens().map((i) => ({ ...i, nome: buscarProduto(i.produtoId).nome }))
    let numero = null
    let subtotal = carrinho.subtotal()
    let arquivosRecebidos = false
    try {
      if (registroDisponivel) {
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
    const texto = mensagemPedido({ itens, cliente: dados, subtotal, precosDemonstrativos: loja.precosDemonstrativos, numero, arquivosRecebidos, comPrecos: precosVisiveis() })
    carrinho.limpar()
    botao.disabled = false
    mostrarSucesso({ numero, texto })
  })

  async function preencherCliente() {
    const cliente = await obterCliente().catch(() => null)
    if (!cliente) return
    if (!form.nome.value) form.nome.value = cliente.nome ?? ''
    if (!form.telefone.value) form.telefone.value = cliente.telefone ?? ''
    if (!form.endereco.value) form.endereco.value = cliente.endereco ?? ''
  }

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
      preencherCliente()
    },
  }
}
