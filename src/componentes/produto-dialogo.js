// Janela "Personalizar produto": tamanho, acabamento, quantidade e arte.
import { porId, escaparHtml } from '../utils/html.js'
import { urlPublica } from '../utils/caminhos.js'
import { valorOuCombinar } from './precos-visiveis.js'
import { precoUnitario, quantidadeValida, taxaArte } from '../servicos/precos.js'
import { validarArquivoArte } from '../servicos/arquivos.js'
import { arquivoArte } from '../config/loja.js'
import { opcoesArte, orientacoesArte } from '../dados/catalogo.js'
import { medidasDoTamanho } from '../editor/medidas.js'
import { abrirDialogo } from './dialogos.js'
import { icone } from './icones.js'

export function criarDialogoProduto({ buscarProduto, nomeCategoria, aoAdicionar }) {
  const form = porId('formProduto')
  let produto = null

  form.arte.innerHTML = opcoesArte.filter((o) => !o.soEditor).map((o) => `<option>${escaparHtml(o.nome)}</option>`).join('')
  form.arquivo.accept = arquivoArte.extensoes
  porId('orientacoesArte').innerHTML = orientacoesArte.map((o) => `<li>${escaparHtml(o)}</li>`).join('')
  porId('dicaArquivoProduto').textContent = `PDF vetorial é o padrão da gráfica. Até ${arquivoArte.tamanhoMaximoMB} MB.`

  const total = () => precoUnitario(produto, Number(form.tamanho.value), Number(form.acabamento.value)) * quantidadeValida(form.quantidade.value) + taxaArte(form.arte.value)
  const atualizarTotal = () => { if (produto) porId('totalProduto').textContent = valorOuCombinar(total()) }
  form.addEventListener('input', atualizarTotal)

  form.arquivo.addEventListener('change', () => {
    const erro = validarArquivoArte(form.arquivo.files[0], arquivoArte)
    porId('erroArquivoProduto').textContent = erro ?? ''
    if (erro) form.arquivo.value = ''
  })

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const arquivo = form.arquivo.files[0] ?? null
    aoAdicionar({
      produtoId: produto.id,
      tamanho: produto.tamanhos[Number(form.tamanho.value)].nome,
      acabamento: produto.acabamentos[Number(form.acabamento.value)].nome,
      arte: form.arte.value,
      arquivo: arquivo?.name ?? '',
      quantidade: quantidadeValida(form.quantidade.value),
    }, arquivo)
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
      porId('descricaoProduto').textContent = `${produto.descricao} Vendido por ${produto.unidade}.`
      porId('detalhesProduto').innerHTML = (produto.detalhes ?? [])
        .map((d) => `<li>${icone('check')}${escaparHtml(d)}</li>`).join('')
      porId('rotuloQuantidade').textContent = produto.unidade.startsWith('kit') ? 'Quantidade de kits' : 'Quantidade'
      form.tamanho.innerHTML = opcoes(produto.tamanhos)
      form.acabamento.innerHTML = opcoes(produto.acabamentos)
      form.quantidade.value = 1
      porId('linkCriarArte').href = `${import.meta.env.BASE_URL}criar-arte/?produto=${encodeURIComponent(produto.id)}`
      porId('linkCriarArte').classList.toggle('oculto', !produto.tamanhos.some((t) => medidasDoTamanho(t.nome)))
      atualizarTotal()
      abrirDialogo('dialogoProduto')
    },
  }
}
