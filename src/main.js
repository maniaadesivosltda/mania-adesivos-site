// Ponto de entrada: carrega os dados e liga os componentes da página.
import './estilos/tokens.css'
import './estilos/base.css'
import './estilos/cabecalho.css'
import './estilos/inicio.css'
import './estilos/catalogo.css'
import './estilos/dialogos.css'
import './estilos/rodape.css'

import { porId } from './utils/html.js'
import { loja, chavesArmazenamento } from './config/loja.js'
import {
  listarCategorias, listarProdutos, listarServicos, listarPortfolio, listarDestaques,
  buscarProdutoLocal, buscarCategoriaLocal,
} from './servicos/catalogo.js'
import { criarCarrinho } from './servicos/carrinho.js'
import { linkWhatsApp } from './servicos/whatsapp.js'
import { configurarDialogos } from './componentes/dialogos.js'
import { mostrarAviso } from './componentes/aviso.js'
import { iniciarDestaques } from './componentes/destaques.js'
import { criarVitrine } from './componentes/vitrine.js'
import { desenharServicos, desenharPortfolio } from './componentes/secoes.js'
import { criarDialogoProduto } from './componentes/produto-dialogo.js'
import { criarDialogoCarrinho } from './componentes/carrinho-dialogo.js'
import { criarDialogoCheckout } from './componentes/checkout-dialogo.js'
import { criarDialogoOrcamento } from './componentes/orcamento-dialogo.js'

function obterArmazenamento() {
  try { return window.localStorage } catch { return undefined }
}

function configurarMenuCategorias() {
  const botao = porId('botaoTodas')
  const menu = porId('megamenu')
  const fechar = () => { menu.classList.add('oculto'); botao.setAttribute('aria-expanded', 'false') }
  botao.addEventListener('click', () => {
    const aberto = menu.classList.toggle('oculto') === false
    botao.setAttribute('aria-expanded', String(aberto))
  })
  document.addEventListener('click', (e) => { if (!e.target.closest('#megamenu, #botaoTodas')) fechar() })
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar() })
  return fechar
}

async function iniciar() {
  const [categorias, produtos, servicos, portfolio, destaques] = await Promise.all([
    listarCategorias(), listarProdutos(), listarServicos(), listarPortfolio(), listarDestaques(),
  ])

  const nomeCategoria = (id) => buscarCategoriaLocal(id)?.nome ?? ''
  const carrinho = criarCarrinho({
    buscarProduto: buscarProdutoLocal,
    armazenamento: obterArmazenamento(),
    chave: chavesArmazenamento.carrinho,
  })

  configurarDialogos()
  const fecharMenu = configurarMenuCategorias()
  const vitrine = criarVitrine({ categorias, produtos })
  desenharServicos(servicos)
  desenharPortfolio(portfolio)

  const orcamento = criarDialogoOrcamento({ servicos })
  const checkout = criarDialogoCheckout({ carrinho, buscarProduto: buscarProdutoLocal })
  const dialogoCarrinho = criarDialogoCarrinho({ carrinho, buscarProduto: buscarProdutoLocal, aoFinalizar: () => checkout.abrir() })
  const dialogoProduto = criarDialogoProduto({
    buscarProduto: buscarProdutoLocal,
    nomeCategoria,
    aoAdicionar(item) {
      carrinho.adicionar(item)
      dialogoCarrinho.abrir()
      mostrarAviso('Produto adicionado ao carrinho!')
    },
  })

  iniciarDestaques(destaques, (destino) => {
    if (destino === 'servicos') porId('servicos').scrollIntoView({ behavior: 'smooth' })
    else vitrine.filtrar(destino)
  })

  porId('formBusca').addEventListener('submit', (e) => {
    e.preventDefault()
    vitrine.buscar(porId('campoBusca').value)
  })
  porId('botaoCarrinho').addEventListener('click', () => dialogoCarrinho.abrir())
  porId('botaoWhatsapp').href = linkWhatsApp(loja.whatsapp, 'Olá, Mania Adesivos! Vim pelo site.')

  // Ações declaradas no HTML: data-categoria, data-produto, data-orcamento.
  document.addEventListener('click', (e) => {
    const alvo = e.target.closest('[data-categoria], [data-produto], [data-orcamento]')
    if (!alvo || alvo.closest('dialog')) return
    e.preventDefault()
    if (alvo.dataset.categoria) { fecharMenu(); vitrine.filtrar(alvo.dataset.categoria) }
    else if (alvo.dataset.produto) dialogoProduto.abrir(alvo.dataset.produto)
    else orcamento.abrir(alvo.dataset.orcamento)
  })

  porId('anoAtual').textContent = new Date().getFullYear()
}

iniciar()
