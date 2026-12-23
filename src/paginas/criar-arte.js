// Página /criar-arte/: editor "Crie sua arte". O cliente monta a arte, salva na conta (ou como rascunho
// neste aparelho), baixa o PDF vetorial ou adiciona ao carrinho pagando só o material e a taxa da plataforma.
import '@fontsource-variable/inter'
import '@fontsource-variable/saira/wght-italic.css'
import '../estilos/tokens.css'
import '../estilos/base.css'
import '../estilos/dialogos.css'
import '../estilos/editor.css'
import '../componentes/pagina-pronta.js'

import { porId, escaparHtml } from '../utils/html.js'
import { dinheiro } from '../utils/formato.js'
import { chavesArmazenamento } from '../config/loja.js'
import { opcoesArte } from '../dados/catalogo.js'
import { inserirIcones } from '../componentes/icones.js'
import { mostrarAviso } from '../componentes/aviso.js'
import { ocupado } from '../componentes/formulario.js'
import { carregarCatalogo } from '../servicos/catalogo.js'
import { criarCarrinho } from '../servicos/carrinho.js'
import { precoUnitario, quantidadeValida, taxaArte } from '../servicos/precos.js'
import { enviarArquivo } from '../servicos/pedidos.js'
import { bancoConfigurado } from '../servicos/supabase.js'
import { sessaoAtual } from '../servicos/autenticacao.js'
import { abrirArte, salvarArte } from '../servicos/artes.js'
import { validarArquivoArte } from '../servicos/arquivos.js'
import { medidasDoTamanho, produtosDoEditor } from '../editor/medidas.js'
import { FAMILIAS, carregarFontesNaTela, temNegrito } from '../editor/fontes.js'
import { gerarPdf, nomeDoPdf } from '../editor/exportar.js'
import { criarTela } from '../editor/tela.js'

const BASE = import.meta.env.BASE_URL
const ARTE_DO_EDITOR = opcoesArte.find((o) => o.soEditor).nome
const CHAVE_RASCUNHO = 'mania-rascunho-arte-v1'
const IMAGEM_MAXIMA_MB = 5
const CORES = ['#292a2d', '#000000', '#ffffff', '#e3111b', '#f90101', '#ff7a00', '#f4b400', '#25d366', '#2a7de1', '#7b3fe4']

const parametros = new URLSearchParams(location.search)
let produtos = []
let tela = null
let arteId = Number(parametros.get('arte')) || null
let logado = false
let temporizadorRascunho

const produtoAtual = () => produtos.find((p) => p.id === porId('produtoArte').value)
const tamanhosComMedida = (p) => p.tamanhos.map((t, i) => ({ ...t, i })).filter((t) => medidasDoTamanho(t.nome))
const tamanhoAtual = () => produtoAtual().tamanhos[Number(porId('tamanhoArte').value)]

// ---------- Formato e preço ----------
function preencherProdutos() {
  porId('produtoArte').innerHTML = produtos.map((p) => `<option value="${escaparHtml(p.id)}">${escaparHtml(p.nome)}</option>`).join('')
}

function preencherOpcoes() {
  const p = produtoAtual()
  porId('tamanhoArte').innerHTML = tamanhosComMedida(p).map((t) => `<option value="${t.i}">${escaparHtml(t.nome)}</option>`).join('')
  porId('acabamentoArte').innerHTML = p.acabamentos.map((a, i) => `<option value="${i}">${escaparHtml(a.nome)}</option>`).join('')
}

function selecionarFormato(produtoId, tamanho, acabamento) {
  if (produtos.some((p) => p.id === produtoId)) porId('produtoArte').value = produtoId
  preencherOpcoes()
  const p = produtoAtual()
  const iTam = p.tamanhos.findIndex((t) => t.nome === tamanho)
  if (iTam >= 0 && medidasDoTamanho(tamanho)) porId('tamanhoArte').value = iTam
  const iAcab = p.acabamentos.findIndex((a) => a.nome === acabamento)
  if (iAcab >= 0) porId('acabamentoArte').value = iAcab
}

function atualizarPreco() {
  const p = produtoAtual()
  const qtd = quantidadeValida(porId('quantidadeArte').value)
  const material = precoUnitario(p, Number(porId('tamanhoArte').value), Number(porId('acabamentoArte').value)) * qtd
  const taxa = taxaArte(ARTE_DO_EDITOR)
  porId('valorMaterial').textContent = `${dinheiro(material)} (${qtd}× ${p.unidade})`
  porId('valorTaxa').textContent = dinheiro(taxa)
  porId('valorTotal').textContent = dinheiro(material + taxa)
}

// ---------- Painel do selecionado ----------
const ehTexto = (o) => typeof o?.text === 'string'

function atualizarPainel() {
  const atual = tela.selecionado()
  porId('semSelecao').classList.toggle('oculto', Boolean(atual))
  porId('controlesSelecao').classList.toggle('oculto', !atual)
  porId('desfazer').disabled = !tela.podeDesfazer()
  porId('controlesTexto').classList.toggle('oculto', !ehTexto(atual))
  if (ehTexto(atual)) {
    porId('fonteTexto').value = atual.fontFamily
    porId('negritoTexto').checked = atual.fontWeight === 'bold'
    porId('negritoTexto').disabled = !temNegrito(atual.fontFamily)
  }
  guardarRascunho()
}

function paleta(elemento, aoEscolher) {
  elemento.innerHTML = CORES.map((c) => `<button type="button" style="--cor:${c}" data-cor="${c}" aria-label="Cor ${c}"></button>`).join('') +
    '<label class="cor-livre" title="Outra cor"><span class="so-leitor">Outra cor</span><input type="color" value="#e3111b"></label>'
  elemento.addEventListener('click', (e) => { const b = e.target.closest('[data-cor]'); if (b) aoEscolher(b.dataset.cor) })
  elemento.querySelector('input').addEventListener('input', (e) => aoEscolher(e.target.value))
}

// ---------- Rascunho, salvar e exportar ----------
function guardarRascunho() {
  clearTimeout(temporizadorRascunho)
  temporizadorRascunho = setTimeout(() => {
    try {
      localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify({
        arteId, nome: porId('nomeArte').value, produtoId: produtoAtual().id, tamanho: tamanhoAtual().nome,
        acabamento: produtoAtual().acabamentos[Number(porId('acabamentoArte').value)].nome, projeto: tela.projeto(),
      }))
    } catch { /* sem espaço: o rascunho fica só na tela */ }
  }, 600)
}

function lerRascunho() {
  try { return JSON.parse(localStorage.getItem(CHAVE_RASCUNHO) ?? 'null') } catch { return null }
}

async function salvarNaConta() {
  const medidas = medidasDoTamanho(tamanhoAtual().nome)
  arteId = await salvarArte({
    id: arteId, nome: porId('nomeArte').value, produtoId: produtoAtual().id, tamanho: tamanhoAtual().nome,
    larguraMm: medidas.larguraMm, alturaMm: medidas.alturaMm, conteudo: tela.projeto(), previa: tela.previa(),
  })
  const url = new URL(location.href)
  url.searchParams.set('arte', arteId)
  history.replaceState(null, '', url)
  guardarRascunho()
}

async function salvar(e) {
  if (!logado) {
    guardarRascunho()
    mostrarAviso('Rascunho salvo neste aparelho. Entre na conta para guardar na nuvem.')
    return
  }
  try {
    await ocupado(e.currentTarget, 'Salvando…', salvarNaConta)
    mostrarAviso('Arte salva em Minhas artes')
  } catch (erro) {
    mostrarAviso(erro.message)
  }
}

function baixar(blob, nome) {
  const url = URL.createObjectURL(blob)
  const link = Object.assign(document.createElement('a'), { href: url, download: nome })
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

const pdfDaArte = async () => {
  tela.canvas.discardActiveObject()
  return gerarPdf(tela.canvas, tela.area())
}

async function baixarPdf(e) {
  if (!tela.temConteudo()) return mostrarAviso('Adicione algo à arte primeiro.')
  try {
    const blob = await ocupado(e.currentTarget, 'Gerando…', pdfDaArte)
    baixar(blob, nomeDoPdf(porId('nomeArte').value))
  } catch {
    mostrarAviso('Não foi possível gerar o PDF. Tente de novo.')
  }
}

async function adicionarAoCarrinho(e, buscarProduto) {
  if (!tela.temConteudo()) return mostrarAviso('Adicione algo à arte primeiro.')
  try {
    await ocupado(e.currentTarget, 'Preparando a arte…', async () => {
      const nome = nomeDoPdf(porId('nomeArte').value)
      const blob = await pdfDaArte()
      const arquivo = new File([blob], nome, { type: 'application/pdf' })
      // Com banco: o PDF já sobe agora e o pedido usa o caminho salvo. Sem banco: o cliente anexa no WhatsApp.
      const caminho = bancoConfigurado ? await enviarArquivo(arquivo) : ''
      if (!caminho) baixar(blob, nome)
      if (logado) await salvarNaConta().catch(() => {})
      const p = produtoAtual()
      criarCarrinho({ buscarProduto, armazenamento: localStorage, chave: chavesArmazenamento.carrinho }).adicionar({
        produtoId: p.id, tamanho: tamanhoAtual().nome, acabamento: p.acabamentos[Number(porId('acabamentoArte').value)].nome,
        arte: ARTE_DO_EDITOR, arquivo: nome, caminho, quantidade: quantidadeValida(porId('quantidadeArte').value),
      })
    })
    location.href = `${BASE}?carrinho=1`
  } catch {
    mostrarAviso('Não foi possível preparar a arte. Tente de novo.')
  }
}

// ---------- Início ----------
function ligarEventos(buscarProduto) {
  const mudarFormato = () => {
    tela.definirTamanho(medidasDoTamanho(tamanhoAtual().nome))
    atualizarPreco()
  }
  porId('produtoArte').addEventListener('change', () => { preencherOpcoes(); mudarFormato() })
  porId('tamanhoArte').addEventListener('change', mudarFormato)
  porId('acabamentoArte').addEventListener('change', () => { atualizarPreco(); guardarRascunho() })
  porId('quantidadeArte').addEventListener('input', atualizarPreco)
  porId('nomeArte').addEventListener('input', guardarRascunho)

  const ferramentas = { texto: tela.adicionarTexto, retangulo: tela.adicionarRetangulo, circulo: tela.adicionarCirculo }
  document.querySelectorAll('[data-ferramenta]').forEach((b) => b.addEventListener('click', () => ferramentas[b.dataset.ferramenta]()))
  porId('imagemArte').addEventListener('change', async (e) => {
    const arquivo = e.target.files[0]
    e.target.value = ''
    if (!arquivo) return
    const erro = validarArquivoArte(arquivo, { tamanhoMaximoMB: IMAGEM_MAXIMA_MB, tipos: ['image/svg+xml', 'image/png', 'image/jpeg', 'image/webp'] })
    if (erro) return mostrarAviso(erro)
    try { await tela.adicionarImagem(arquivo) } catch { mostrarAviso('Não foi possível abrir esta imagem.') }
  })

  const acoes = {
    centralizar: tela.centralizar, duplicar: tela.duplicar, excluir: tela.excluirSelecionado,
    frente: () => tela.ordenar(true), tras: () => tela.ordenar(false),
  }
  document.querySelectorAll('[data-acao]').forEach((b) => b.addEventListener('click', () => acoes[b.dataset.acao]()))
  porId('desfazer').addEventListener('click', () => tela.desfazer())

  porId('fonteTexto').innerHTML = FAMILIAS.map((f) => `<option style="font-family:'${f}'">${escaparHtml(f)}</option>`).join('')
  porId('fonteTexto').addEventListener('change', (e) => {
    tela.alterar({ fontFamily: e.target.value, ...(temNegrito(e.target.value) ? {} : { fontWeight: 'normal' }) })
    atualizarPainel()
  })
  porId('negritoTexto').addEventListener('change', (e) => tela.alterar({ fontWeight: e.target.checked ? 'bold' : 'normal' }))
  paleta(porId('paletaObjeto'), (cor) => tela.alterar({ fill: cor }))
  paleta(porId('paletaFundo'), (cor) => tela.corDoFundo(cor))

  document.addEventListener('keydown', (e) => {
    const digitando = e.target.closest('input, select, textarea') || tela.selecionado()?.isEditing
    if (digitando) return
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); tela.excluirSelecionado() }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); tela.desfazer() }
  })

  porId('salvarArte').addEventListener('click', salvar)
  porId('baixarPdf').addEventListener('click', baixarPdf)
  porId('adicionarCarrinho').addEventListener('click', (e) => adicionarAoCarrinho(e, buscarProduto))
}

async function abrirInicial() {
  if (arteId && logado) {
    try {
      const arte = await abrirArte(arteId)
      porId('nomeArte').value = arte.nome
      selecionarFormato(arte.produto_id, arte.tamanho)
      await tela.abrirProjeto(arte.conteudo, { larguraMm: Number(arte.largura_mm), alturaMm: Number(arte.altura_mm) })
      return
    } catch (erro) {
      mostrarAviso(erro.message)
      arteId = null
    }
  }
  const rascunho = parametros.has('nova') ? null : lerRascunho()
  if (rascunho?.projeto) {
    porId('nomeArte').value = rascunho.nome || 'Minha arte'
    selecionarFormato(rascunho.produtoId, rascunho.tamanho, rascunho.acabamento)
    if (logado) arteId = rascunho.arteId ?? null
    await tela.abrirProjeto(rascunho.projeto, medidasDoTamanho(tamanhoAtual().nome))
    return
  }
  selecionarFormato(parametros.get('produto'), parametros.get('tamanho'))
  tela.definirTamanho(medidasDoTamanho(tamanhoAtual().nome))
}

async function iniciar() {
  inserirIcones()
  const [catalogo, sessao] = await Promise.all([carregarCatalogo(), sessaoAtual().catch(() => null), carregarFontesNaTela().catch(() => {})])
  produtos = produtosDoEditor(catalogo.produtos)
  logado = Boolean(sessao)
  if (logado) {
    porId('linhaConta').href = `${BASE}conta/#artes`
    porId('linhaConta').querySelector('span').textContent = 'Minhas artes'
  } else {
    porId('linhaConta').href = `${BASE}entrar/?voltar=${encodeURIComponent(location.pathname + location.search)}`
  }
  const buscarProduto = (id) => catalogo.produtos.find((p) => p.id === id)
  preencherProdutos()
  tela = criarTela(porId('telaArte'), porId('molduraEditor'), () => atualizarPainel())
  ligarEventos(buscarProduto)
  await abrirInicial()
  atualizarPreco()
  atualizarPainel()
}

iniciar()
