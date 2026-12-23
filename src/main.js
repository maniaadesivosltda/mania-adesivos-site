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
import './estilos/animacoes.css'

import { porId } from './utils/html.js'
import { loja, chavesArmazenamento } from './config/loja.js'
import { carregarCatalogo } from './servicos/catalogo.js'
import { criarCarrinho } from './servicos/carrinho.js'
import { linkWhatsApp, mensagemCarrinho, mensagemOrcamentoRapido } from './servicos/whatsapp.js'
import { configurarEscolhaCanal, escolherCanal } from './componentes/canal-dialogo.js'
import { inserirIcones } from './componentes/icones.js'
import { loginDisponivel, sessaoAtual, aoMudarSessao } from './servicos/autenticacao.js'
import { meuPerfil, meusFavoritos, alternarFavorito, meusEnderecos, enderecoEmTexto } from './servicos/conta.js'
import { formatarTelefone } from './servicos/validacao.js'
import { configurarDialogos } from './componentes/dialogos.js'
import { mostrarAviso } from './componentes/aviso.js'
import { iniciarDestaques } from './componentes/destaques.js'
import { criarVitrine } from './componentes/vitrine.js'
import { desenharServicos, desenharPortfolio } from './componentes/secoes.js'
import { criarDialogoProduto } from './componentes/produto-dialogo.js'
import { criarDialogoCarrinho } from './componentes/carrinho-dialogo.js'
import { criarDialogoCheckout } from './componentes/checkout-dialogo.js'
import { criarDialogoOrcamento } from './componentes/orcamento-dialogo.js'
import { definirPrecosVisiveis, precosVisiveis } from './componentes/precos-visiveis.js'
import { lerConfiguracoes, CONFIGURACOES_PADRAO } from './servicos/configuracoes.js'
import { carregarEquipe, depoimentosAprovados } from './servicos/equipe.js'
import { desenharEquipe, desenharDepoimentos, criarDialogoDepoimento } from './componentes/equipe-secao.js'
import { iniciarStatusHorario, configurarAvisoHorario, comAvisoHorario } from './componentes/aviso-horario.js'
import { iniciarAnimacoes } from './componentes/animacoes.js'
import './componentes/tema.js'
import './componentes/lista-suspensa.js'
import { areas as areasLocais } from './dados/equipe.js'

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
  ;['botaoWhatsapp', 'botaoWhatsappContato', 'botaoWhatsappRodape', 'botaoWhatsappBeneficio'].forEach((id) => { porId(id).href = link })
  document.querySelectorAll('[data-mapa]').forEach((a) => { a.href = loja.mapa })
  document.querySelectorAll('[data-impressao-3d]').forEach((a) => { a.href = loja.impressao3d.url })
  document.querySelectorAll('[data-mercado]').forEach((a) => { a.href = loja.impressao3d[a.dataset.mercado] })
}

function configurarCredito() {
  porId('linkCredito').href = loja.credito.url
  porId('linkCredito').querySelector('span').textContent = loja.credito.chamada
  porId('nomeCredito').textContent = loja.credito.nome
}

/** Equipe e depoimentos (não travam o resto da página se falharem). */
async function iniciarEquipe() {
  try {
    const equipe = await carregarEquipe()
    desenharEquipe(equipe)
    const dialogo = criarDialogoDepoimento()
    porId('botaoDepoimento').addEventListener('click', () => dialogo.abrir())
    desenharDepoimentos(await depoimentosAprovados().catch(() => []), equipe.funcionarios)
    return equipe
  } catch (erro) {
    console.warn('Equipe indisponível.', erro?.message)
    return null
  }
}

const BASE = import.meta.env.BASE_URL
const irParaLogin = (voltar = location.pathname + location.hash) =>
  location.assign(`${BASE}entrar/?voltar=${encodeURIComponent(voltar)}`)

/** Cabeçalho: "Entrar" para visitantes, nome e link da conta para quem está logado. */
function desenharConta(perfil) {
  const link = porId('linkConta')
  if (perfil) {
    link.href = `${BASE}conta/`
    porId('saudacaoConta').textContent = `Olá, ${perfil.nome.trim().split(/\s+/)[0] || 'cliente'}`
    porId('rotuloConta').textContent = 'Minha conta'
  } else {
    link.href = `${BASE}entrar/?voltar=${encodeURIComponent(BASE)}`
    porId('saudacaoConta').textContent = 'Olá, visitante'
    porId('rotuloConta').textContent = 'Entrar'
  }
  link.setAttribute('aria-label', perfil ? 'Minha conta' : 'Entrar ou criar conta')
}

/** Dados de quem está logado para o checkout (nome, WhatsApp e endereço principal). */
async function clienteDoCheckout() {
  const perfil = await meuPerfil()
  if (!perfil) return null
  const enderecos = await meusEnderecos().catch(() => [])
  return { nome: perfil.nome, telefone: formatarTelefone(perfil.telefone), endereco: enderecos[0] ? enderecoEmTexto(enderecos[0]) : '' }
}

async function iniciar() {
  inserirIcones()
  iniciarAnimacoes()
  configurarDialogos()
  configurarLinksWhatsapp()
  configurarCredito()
  iniciarStatusHorario()
  configurarAvisoHorario()
  const fecharMenu = configurarMenuCategorias()
  porId('anoAtual').textContent = new Date().getFullYear()
  porId('seloPrecos').classList.toggle('oculto', !loja.precosDemonstrativos)

  // Configurações antes de desenhar: o painel pode esconder os preços do site.
  const [{ categorias, produtos, servicos, portfolio, destaques }, configuracoes] = await Promise.all([
    carregarCatalogo(), lerConfiguracoes().catch(() => CONFIGURACOES_PADRAO),
  ])
  definirPrecosVisiveis(configuracoes.exibir_precos)
  const buscarProduto = (id) => produtos.find((p) => p.id === id)
  const nomeCategoria = (id) => categorias.find((c) => c.id === id)?.nome ?? ''

  // Arquivos escolhidos nesta visita (o navegador não guarda arquivos entre recarregamentos).
  const arquivos = new Map()

  const carrinho = criarCarrinho({ buscarProduto, armazenamento: obterArmazenamento(), chave: chavesArmazenamento.carrinho })
  let logado = false
  const vitrine = criarVitrine({
    categorias,
    produtos,
    async aoFavoritar(produtoId, favoritar) {
      if (!loginDisponivel) return mostrarAviso('Favoritos disponíveis em breve')
      if (!logado) {
        try { sessionStorage.setItem(chavesArmazenamento.favoritoPendente, produtoId) } catch { /* sem armazenamento: só não lembra */ }
        return irParaLogin(`${BASE}#catalogo`)
      }
      try {
        await alternarFavorito(produtoId, favoritar)
        vitrine.marcarFavoritos(await meusFavoritos())
        mostrarAviso(favoritar ? 'Adicionado aos favoritos' : 'Removido dos favoritos')
      } catch (erro) {
        mostrarAviso(erro.message)
      }
    },
  })
  desenharServicos(servicos)
  desenharPortfolio(portfolio)

  // O formulário de orçamento lista os serviços com responsável, para o pedido já cair com a pessoa certa.
  // Começa com os dados locais e troca pelos do banco (editados no painel) quando chegarem.
  const orcamento = criarDialogoOrcamento({ areas: areasLocais })
  iniciarEquipe().then((equipe) => { if (equipe) orcamento.definirServicos(equipe.areas) })
  const checkout = criarDialogoCheckout({
    carrinho, buscarProduto, obterArquivo: (nome) => arquivos.get(nome), obterCliente: () => (logado ? clienteDoCheckout() : null),
  })
  // Antes de finalizar ou pedir orçamento: aviso de fora do horário (se for o caso) e escolha entre site e WhatsApp.
  const finalizar = () => comAvisoHorario(() => escolherCanal({
    assunto: 'seu pedido',
    site: () => checkout.abrir(),
    mensagem: mensagemCarrinho({
      itens: carrinho.itens().map((i) => ({ ...i, nome: buscarProduto(i.produtoId).nome })),
      subtotal: carrinho.subtotal(), precosDemonstrativos: loja.precosDemonstrativos, comPrecos: precosVisiveis(),
    }),
  }))
  const pedirOrcamento = (servico) => comAvisoHorario(() => escolherCanal({
    assunto: 'seu orçamento', site: () => orcamento.abrir(servico), mensagem: mensagemOrcamentoRapido(servico),
  }))
  configurarEscolhaCanal()
  const dialogoCarrinho = criarDialogoCarrinho({ carrinho, buscarProduto, aoFinalizar: () => { if (carrinho.totalItens()) finalizar() } })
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
    else pedirOrcamento(alvo.dataset.orcamento)
  })

  // Links de outras páginas: ?produto=<id> abre a personalização; ?carrinho=1 abre o carrinho;
  // ?orcamento=arte abre o orçamento com a arte do editor ("Outro" produto).
  const parametros = new URLSearchParams(location.search)
  if (parametros.get('produto')) dialogoProduto.abrir(parametros.get('produto'))
  else if (parametros.has('carrinho')) dialogoCarrinho.abrir()
  else if (parametros.get('orcamento') === 'arte') {
    let arte = null
    try { arte = JSON.parse(sessionStorage.getItem(chavesArmazenamento.orcamentoArte) ?? 'null') } catch { /* sem armazenamento */ }
    if (arte?.anexo) {
      comAvisoHorario(() => escolherCanal({
        assunto: 'seu orçamento',
        site: () => orcamento.abrir('', arte),
        mensagem: `Olá, Mania Adesivos! Criei uma arte no site e quero um orçamento de ${arte.produto} (${arte.medidas}). Vou enviar o PDF aqui.`,
      }))
    }
  }
  if (parametros.size) history.replaceState(null, '', location.pathname + location.hash)

  // Conta: o cabeçalho e os favoritos acompanham o login (inclusive em outra aba).
  if (loginDisponivel) {
    const atualizarConta = async (sessao) => {
      const perfil = sessao ? await meuPerfil().catch(() => null) : null
      logado = Boolean(perfil) // sessão antiga de uma conta que não existe mais conta como visitante
      desenharConta(perfil)
      if (logado) await salvarFavoritoPendente()
      vitrine.marcarFavoritos(logado ? await meusFavoritos().catch(() => []) : [])
    }
    // O visitante clicou no coração, entrou na conta e voltou: o favorito já fica salvo.
    const salvarFavoritoPendente = async () => {
      let id = null
      try {
        id = sessionStorage.getItem(chavesArmazenamento.favoritoPendente)
        sessionStorage.removeItem(chavesArmazenamento.favoritoPendente)
      } catch { return }
      if (!id) return
      await alternarFavorito(id, true)
        .then(() => mostrarAviso('Adicionado aos favoritos'))
        .catch((erro) => mostrarAviso(erro.message))
    }
    await atualizarConta(await sessaoAtual())
    aoMudarSessao((sessao, evento) => { if (evento !== 'INITIAL_SESSION' && evento !== 'TOKEN_REFRESHED') atualizarConta(sessao) })
  } else {
    porId('linkConta').classList.add('oculto')
  }
}

iniciar()
