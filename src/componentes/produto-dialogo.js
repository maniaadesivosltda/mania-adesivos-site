// Janela "Personalizar produto": tamanho, acabamento, quantidade e arte.
import { porId, escaparHtml } from '../utils/html.js'
import { urlPublica } from '../utils/caminhos.js'
import { dinheiro } from '../utils/formato.js'
import { precoUnitario, quantidadeValida } from '../servicos/precos.js'
import { validarArquivoArte } from '../servicos/arquivos.js'
import { arquivoArte } from '../config/loja.js'
import { opcoesArte } from '../dados/catalogo.js'
import { abrirDialogo } from './dialogos.js'

export function criarDialogoProduto({ buscarProduto, nomeCategoria, aoAdicionar }) {
  const form = porId('formProduto')
  let produto = null

  porId('arteProduto').innerHTML = opcoesArte.map((o) => `<option>${escaparHtml(o)}</option>`).join('')
  porId('arquivoProduto').accept = arquivoArte.extensoes
  porId('dicaArquivoProduto').textContent =
    `PDF vetorial é o padrão da gráfica. Até ${arquivoArte.tamanhoMaximoMB} MB. O arquivo será anexado na conversa do WhatsApp ao finalizar.`

  const total = () => precoUnitario(produto, Number(form.tamanho.value), Number(form.acabamento.value)) * quantidadeValida(form.quantidade.value)
  const atualizarTotal = () => { if (produto) porId('totalProduto').textContent = dinheiro(total()) }
  form.addEventListener('input', atualizarTotal)

  form.arquivo.addEventListener('change', () => {
    const erro = validarArquivoArte(form.arquivo.files[0], arquivoArte)
    porId('erroArquivoProduto').textContent = erro ?? ''
    if (erro) form.arquivo.value = ''
  })

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    aoAdicionar({
      produtoId: produto.id,
      tamanho: produto.tamanhos[Number(form.tamanho.value)].nome,
      acabamento: produto.acabamentos[Number(form.acabamento.value)].nome,
      arte: form.arte.value,
      arquivo: form.arquivo.files[0]?.name ?? '',
      quantidade: quantidadeValida(form.quantidade.value),
    })
  })

  const opcoes = (lista) => lista.map((o, i) => `<option value="${i}">${escaparHtml(o.nome)}</option>`).join('')

  return {
    abrir(id) {
      produto = buscarProduto(id)
      if (!produto) return
      form.reset()
      porId('erroArquivoProduto').textContent = ''
      porId('imagemProduto').src = urlPublica(produto.imagem)
      porId('imagemProduto').alt = produto.nome
      porId('categoriaProduto').textContent = nomeCategoria(produto.categoria)
      porId('nomeProduto').textContent = produto.nome
      porId('descricaoProduto').textContent = produto.descricao
      porId('unidadeProduto').textContent = `Venda por ${produto.unidade}`
      form.tamanho.innerHTML = opcoes(produto.tamanhos)
      form.acabamento.innerHTML = opcoes(produto.acabamentos)
      form.quantidade.value = 1
      atualizarTotal()
      abrirDialogo('dialogoProduto')
    },
  }
}
