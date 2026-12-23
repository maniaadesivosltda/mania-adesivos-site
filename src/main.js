// Ponto de entrada: carrega o catálogo (banco ou local) e liga os componentes da página.
import '@fontsource-variable/inter'
import '@fontsource-variable/saira/wght-italic.css'
import '@fontsource-variable/saira'
import './estilos/tokens.css'
import './estilos/base.css'
import './estilos/cabecalho.css'
import './estilos/inicio.css'
import './estilos/catalogo.css'
import './estilos/dialogos.css'
import './estilos/rodape.css'

import { porId } from './utils/html.js'
import { loja, chavesArmazenamento } from './config/loja.js'
import { carregarCatalogo } from './servicos/catalogo.js'
import { criarCarrinho } from './servicos/carrinho.js'
import { linkWhatsApp } from './servicos/whatsapp.js'
import { inserirIcones } from './componentes/icones.js'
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

function configurarLinksWhatsapp() {
  const link = linkWhatsApp(loja.whatsapp, 'Olá, Mania Adesivos! Vim pelo site.')
  ;['botaoWhatsapp', 'botaoWhatsappContato', 'botaoWhatsappRodape'].forEach((id) => { porId(id).href = link })
}

async function iniciar() {
  inserirIcones()
  configurarDialogos()
  configurarLinksWhatsapp()
  const fecharMenu = configurarMenuCategorias()
  porId('anoAtual').textContent = new Date().getFullYear()
  porId('seloPrecos').classList.toggle('oculto', !loja.precosDemonstrativos)

  const { categorias, produtos, servicos, portfolio, destaques } = await carregarCatalogo()
  const buscarProduto = (id) => produtos.find((p) => p.id === id)
  const nomeCategoria = (id) => categorias.find((c) => c.id === id)?.nome ?? ''

  // Arquivos escolhidos nesta visita (o navegador não guarda arquivos entre recarregamentos).
  const arquivos = new Map()

  const carrinho = criarCarrinho({ buscarProduto, armazenamento: obterArmazenamento(), chave: chavesArmazenamento.carrinho })
  const vitrine = criarVitrine({ categorias, produtos })
  desenharServicos(servicos)
  desenharPortfolio(portfolio)

  const orcamento = criarDialogoOrcamento({ servicos })
  const checkout = criarDialogoCheckout({ carrinho, buscarProduto, obterArquivo: (nome) => arquivos.get(nome) })
  const dialogoCarrinho = criarDialogoCarrinho({ carrinho, buscarProduto, aoFinalizar: () => checkout.abrir() })
  const dialogoProduto = criarDialogoProduto({
    buscarProduto,
    nomeCategoria,
    aoAdicionar(item, arquivo) {
      if (arquivo) arquivos.set(arquivo.name, arquivo)
      carrinho.adicionar(item)
      dialogoCarrinho.abrir()
      mostrarAviso('Produto adicionado ao carrinho')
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

  // Ações declaradas no HTML: data-categoria, data-produto, data-orcamento.
  document.addEventListener('click', (e) => {
    const alvo = e.target.closest('[data-categoria], [data-produto], [data-orcamento]')
    if (!alvo || alvo.closest('dialog')) return
    e.preventDefault()
    if (alvo.dataset.categoria) { fecharMenu(); vitrine.filtrar(alvo.dataset.categoria) }
    else if (alvo.dataset.produto) dialogoProduto.abrir(alvo.dataset.produto)
    else orcamento.abrir(alvo.dataset.orcamento)
  })
}

iniciar()
