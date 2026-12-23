// Página /criar-arte/: editor "Crie sua arte" no estilo Corel/Photoshop.
// Este arquivo só liga os módulos de src/editor/ (tela, formato, ferramentas, camadas, cor, propriedades,
// réguas, guias e painéis) e cuida de salvar, exportar, carrinho e orçamento.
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
import { inserirIcones, icone } from '../componentes/icones.js'
import { mostrarAviso } from '../componentes/aviso.js'
import { ocupado } from '../componentes/formulario.js'
import { definirPrecosVisiveis, precosVisiveis } from '../componentes/precos-visiveis.js'
import { carregarCatalogo } from '../servicos/catalogo.js'
import { lerConfiguracoes, CONFIGURACOES_PADRAO } from '../servicos/configuracoes.js'
import { criarCarrinho } from '../servicos/carrinho.js'
import { precoUnitario, quantidadeValida, taxaArte } from '../servicos/precos.js'
import { enviarArquivo } from '../servicos/pedidos.js'
import { bancoConfigurado } from '../servicos/supabase.js'
import { sessaoAtual } from '../servicos/autenticacao.js'
import { abrirArte, salvarArte } from '../servicos/artes.js'
import { lerTamanhoLivre } from '../servicos/tamanho-livre.js'
import { comLimite } from '../utils/tempo.js'
import { meuPerfil } from '../servicos/conta.js'
import { ehEquipe } from '../servicos/admin.js'
import { produtosDoEditor } from '../editor/medidas.js'
import { carregarFontesNaTela } from '../editor/fontes.js'
import { aplicarCurvatura, converterEmCurvas } from '../editor/texto.js'
import { gerarPdf, gerarSvgFinal, gerarSvgDoCorte, gerarPng, gerarPrevia, pixelsDoPng, nomeDoPdf } from '../editor/exportar.js'
import { criarTela, PROPS_EXTRAS } from '../editor/tela.js'
import { criarFormato, OUTRO } from '../editor/formato.js'
import { criarFerramentas } from '../editor/ferramentas.js'
import { criarCamadas } from '../editor/camadas.js'
import { criarPainelCor } from '../editor/painel-cor.js'
import { criarPainelEfeitos } from '../editor/efeitos.js'
import { criarPainelImagem } from '../editor/imagem.js'
import { criarConferencia } from '../editor/conferencia.js'
import { criarBiblioteca } from '../editor/biblioteca.js'
import { criarBarraPropriedades } from '../editor/propriedades.js'
import { criarReguas } from '../editor/reguas.js'
import { criarGuias } from '../editor/guias.js'
import { configurarPaineis, configurarModo } from '../editor/paineis.js'
import { abrirArquivoNoEditor, urlArrastada, arquivoDaUrl } from '../editor/importar.js'
import { configurarTelaCheia } from '../editor/tela-cheia.js'
import { criarCaneta } from '../editor/caneta.js'
import { criarCorte } from '../editor/corte.js'
import { operacaoBooleana, formaEmCaminho, alternarNos, ligarSaidaDosNos } from '../editor/vetores.js'

const BASE = import.meta.env.BASE_URL
const ARTE_DO_EDITOR = opcoesArte.find((o) => o.soEditor).nome
const CHAVE_RASCUNHO = 'mania-rascunho-arte-v1'
const SALVAR_NA_CONTA_APOS_MS = 4000
const DESLOCAR_MM = 1

const parametros = new URLSearchParams(location.search)
const opcoes = { grade: false, encaixe: true }
let tela, formato, camadas, painelCor, efeitos, painelImagem, conferencia, propriedades, paineis
let arteId = Number(parametros.get('arte')) || null
let logado = false
let equipe = false // admin e equipe exportam os arquivos de produção; o cliente, só a prévia com marca-d'água
let iniciado = false
let temporizadorRascunho
let temporizadorConta
let areaTransferencia = []

// ---------- Preço e botão principal ----------
function atualizarPedido() {
  conferencia?.conferir()
  const outro = formato.ehOutro()
  const principal = porId('adicionarCarrinho')
  principal.innerHTML = outro
    ? `${icone('send', 'icone icone-p')}<span>Pedir orçamento com esta arte</span>`
    : `${icone('shopping-cart', 'icone icone-p')}<span>Adicionar ao carrinho</span>`
  const qtd = quantidadeValida(porId('quantidadeArte').value)
  const p = formato.produto()
  const taxa = taxaArte(ARTE_DO_EDITOR)
  const combinar = formato.aCombinar()
  porId('valoresArte').classList.toggle('oculto', outro)
  if (p && !combinar) {
    const material = precoUnitario(p, formato.estado.tamanho, formato.estado.acabamento) * qtd
    porId('valorMaterial').textContent = `${dinheiro(material)} (${qtd}× ${p.unidade})`
    porId('valorTaxa').textContent = dinheiro(taxa)
    porId('valorTotal').textContent = dinheiro(material + taxa)
  } else if (p) {
    porId('valorMaterial').textContent = 'A combinar'
    porId('valorTaxa').textContent = dinheiro(taxa)
    porId('valorTotal').textContent = 'A combinar'
  }
  porId('notaPedidoArte').textContent = outro
    ? 'Produto fora do catálogo: a arte vai com o pedido de orçamento e a equipe responde com o valor.'
    : combinar ? 'Tamanho personalizado: a equipe confirma o valor pelo WhatsApp.'
      : precosVisiveis() ? 'Sem custo de criação: você paga o material e a taxa da plataforma.' : 'A equipe confirma o valor pelo WhatsApp.'
  const m = formato.medidas()
  const nomeProduto = outro ? (formato.estado.outroProduto.trim() || 'Outro produto') : p.nome
  porId('statusTamanho').textContent = `${nomeProduto} · ${String(m.larguraMm / 10).replace('.', ',')} × ${String(m.alturaMm / 10).replace('.', ',')} cm${outro ? '' : ` · ${formato.nomeAcabamento()}`}`
}

// ---------- Atualização geral (toda mudança da tela) ----------
function aoMudarTela() {
  if (!iniciado) return
  propriedades.atualizar()
  camadas.desenhar()
  painelCor.sincronizar()
  efeitos.sincronizar()
  painelImagem.sincronizar()
  conferencia.agendar()
  porId('desfazer').disabled = !tela.podeDesfazer()
  porId('refazer').disabled = !tela.podeRefazer()
  guardarRascunho()
}

function atualizarZoom() {
  porId('zoomAjustar').textContent = `${tela.vista().percentual}%`
}

// ---------- Rascunho e conta ----------
function dadosDoFormato() {
  return {
    produtoId: formato.estado.produtoId, tamanho: formato.nomeTamanho(), acabamento: formato.nomeAcabamento(),
    outroProduto: formato.estado.outroProduto,
  }
}

function guardarRascunho() {
  clearTimeout(temporizadorRascunho)
  temporizadorRascunho = setTimeout(() => {
    try {
      localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify({ arteId, nome: porId('nomeArte').value, ...dadosDoFormato(), projeto: tela.projeto() }))
      if (!arteId) porId('statusSalvo').textContent = 'Rascunho salvo neste aparelho'
    } catch { /* sem espaço: o rascunho fica só na tela */ }
  }, 600)
  // Arte já salva na conta: salva de novo sozinha depois de alguns segundos sem mudanças.
  if (arteId && logado) {
    clearTimeout(temporizadorConta)
    porId('statusSalvo').textContent = 'Alterações não salvas'
    temporizadorConta = setTimeout(() => salvarNaConta().catch(() => { porId('statusSalvo').textContent = 'Não foi possível salvar agora' }), SALVAR_NA_CONTA_APOS_MS)
  }
}

function lerRascunho() {
  try { return JSON.parse(localStorage.getItem(CHAVE_RASCUNHO) ?? 'null') } catch { return null }
}

async function salvarNaConta() {
  clearTimeout(temporizadorConta)
  const medidas = formato.medidas()
  const formatoSalvo = dadosDoFormato()
  arteId = await salvarArte({
    id: arteId, nome: porId('nomeArte').value,
    produtoId: formato.ehOutro() ? null : formatoSalvo.produtoId, tamanho: formatoSalvo.tamanho,
    larguraMm: medidas.larguraMm, alturaMm: medidas.alturaMm,
    conteudo: { ...tela.projeto(), mania: { acabamento: formatoSalvo.acabamento, outroProduto: formatoSalvo.outroProduto, outro: formato.ehOutro() } },
    previa: tela.previa(),
  })
  const url = new URL(location.href)
  url.searchParams.set('arte', arteId)
  history.replaceState(null, '', url)
  porId('statusSalvo').textContent = `Salvo na conta às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
}

async function salvar() {
  if (!logado) {
    guardarRascunho()
    mostrarAviso('Rascunho salvo neste aparelho. Entre na conta para guardar na nuvem.')
    return
  }
  try {
    await ocupado(porId('salvarArte'), 'Salvando…', salvarNaConta)
    mostrarAviso('Arte salva em Minhas artes')
  } catch (erro) {
    mostrarAviso(erro.message)
  }
}

// ---------- Exportar ----------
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

/** Exportações do cliente: só prévia em imagem, com marca-d'água (o arquivo de produção vai direto para a equipe no pedido). */
const PREVIAS = {
  'previa-png': { nome: 'Prévia em PNG', dica: "Imagem com marca-d'água", icone: 'image-down', gerar: async () => [await gerarPrevia(tela.canvas, tela.area(), 'png'), 'png'] },
  'previa-pdf': { nome: 'Prévia em PDF', dica: "Imagem com marca-d'água", icone: 'file-text', gerar: async () => [await gerarPrevia(tela.canvas, tela.area(), 'pdf'), 'pdf'] },
}

/** Exportações da equipe: id → { nome, dica, gerar() → [blob, extensão] }. */
const EXPORTACOES = {
  pdf: { nome: 'PDF vetorial', dica: 'Para impressão e corte (recomendado)', icone: 'file-text', gerar: async () => [await pdfDaArte(), 'pdf'] },
  svg: {
    nome: 'SVG', dica: 'Vetor para outros programas', icone: 'file-down',
    gerar: async () => { tela.canvas.discardActiveObject(); return [new Blob([await gerarSvgFinal(tela.canvas, tela.area())], { type: 'image/svg+xml' }), 'svg'] },
  },
  png: { nome: 'PNG 300 DPI', dica: 'Imagem em alta resolução', icone: 'image-down', gerar: async () => [await gerarPng(tela.canvas, tela.area(), { dpi: 300 }), 'png'] },
  corte: {
    nome: 'SVG do corte', dica: 'Só a linha magenta, para a plotter', icone: 'scissors',
    gerar: async () => {
      if (!tela.objetos().some((o) => o.corte)) throw new Error('Crie o contorno de corte no painel Corte primeiro.')
      tela.canvas.discardActiveObject()
      return [new Blob([gerarSvgDoCorte(tela.canvas, tela.area())], { type: 'image/svg+xml' }), 'svg']
    },
  },
  'png-transparente': { nome: 'PNG transparente', dica: 'Sem a cor de fundo', icone: 'image-down', gerar: async () => [await gerarPng(tela.canvas, tela.area(), { dpi: 300, transparente: true }), 'png'] },
}

function configurarExportar() {
  const botao = porId('botaoExportar')
  const menu = porId('menuExportar')
  const opcoes = () => (equipe ? EXPORTACOES : PREVIAS)
  const desenhar = () => {
    if (!logado) {
      menu.innerHTML = `<p class="nota-menu">Entre na sua conta para exportar a arte.</p>
        <a class="btn btn-p" href="${escaparHtml(porId('linhaConta').href)}">${icone('user', 'icone icone-p')}Entrar</a>`
      return
    }
    const { dpiReal } = pixelsDoPng(tela.area(), 300)
    menu.innerHTML = (equipe ? '' : '<p class="nota-menu">O arquivo para produção vai direto para a equipe quando você faz o pedido.</p>') + Object.entries(opcoes()).map(([id, e]) => `
      <button type="button" role="menuitem" data-exportar="${id}">${icone(e.icone, 'icone icone-p')}
        <span><b>${escaparHtml(e.nome)}</b><small>${escaparHtml(id.startsWith('png') && dpiReal < 300 ? `Arte grande: sai com ${dpiReal} DPI` : e.dica)}</small></span></button>`).join('')
  }
  const fechar = () => { menu.classList.add('oculto'); botao.setAttribute('aria-expanded', 'false') }
  botao.addEventListener('click', () => {
    if (!menu.classList.contains('oculto')) return fechar()
    desenhar()
    menu.classList.remove('oculto')
    botao.setAttribute('aria-expanded', 'true')
    menu.querySelector('button, a')?.focus()
  })
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.menu-exportar')) fechar() })
  menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { fechar(); botao.focus() } })
  menu.addEventListener('click', async (e) => {
    const item = e.target.closest('[data-exportar]')
    if (!item) return
    fechar()
    if (!tela.temConteudo()) return mostrarAviso('Adicione algo à arte primeiro.')
    try {
      const [blob, extensao] = await ocupado(botao, 'Gerando…', opcoes()[item.dataset.exportar].gerar)
      baixar(blob, nomeDoPdf(porId('nomeArte').value, extensao))
    } catch (erro) {
      mostrarAviso(erro?.message?.includes('Crie') ? erro.message : 'Não foi possível exportar. Tente de novo.')
    }
  })
}

// ---------- Carrinho e orçamento ----------
async function prepararPdf() {
  const nome = nomeDoPdf(porId('nomeArte').value)
  const blob = await pdfDaArte()
  const arquivo = new File([blob], nome, { type: 'application/pdf' })
  // Com banco: o PDF de produção sobe direto para a equipe (o cliente não baixa).
  // Sem banco (site de demonstração): o cliente baixa só a prévia com marca-d'água para anexar no WhatsApp.
  const caminho = bancoConfigurado ? await enviarArquivo(arquivo) : ''
  if (!caminho) baixar(equipe ? blob : await gerarPrevia(tela.canvas, tela.area(), 'pdf'), nome)
  if (logado) await salvarNaConta().catch(() => {})
  return { nome, caminho }
}

async function concluir(buscarProduto) {
  if (!tela.temConteudo()) return mostrarAviso('Adicione algo à arte primeiro.')
  const quantidade = quantidadeValida(porId('quantidadeArte').value)
  if (formato.ehOutro() && !formato.estado.outroProduto.trim()) {
    paineis.abrir('formato')
    porId('outroProduto').focus()
    return mostrarAviso('Conte qual é o produto para a equipe orçar.')
  }
  const problemas = conferencia.problemas()
  if (problemas.length) {
    paineis.abrir('pedido')
    const seguir = confirm(`A conferência achou ${problemas.length} ${problemas.length === 1 ? 'ponto' : 'pontos'} que podem sair ruins na impressão (veja no painel Pedido).\n\nEnviar mesmo assim? A equipe confere antes de produzir.`)
    if (!seguir) return
  }
  try {
    await ocupado(porId('adicionarCarrinho'), 'Preparando a arte…', async () => {
      const { nome, caminho } = await prepararPdf()
      const previa = tela.previa(160)
      if (formato.ehOutro()) {
        const m = formato.medidas()
        sessionStorage.setItem(chavesArmazenamento.orcamentoArte, JSON.stringify({
          produto: formato.estado.outroProduto.trim(), medidas: `${String(m.larguraMm / 10).replace('.', ',')} × ${String(m.alturaMm / 10).replace('.', ',')} cm`,
          quantidade, anexo: { nome, caminho, previa },
        }))
        location.href = `${BASE}?orcamento=arte`
        return
      }
      criarCarrinho({ buscarProduto, armazenamento: localStorage, chave: chavesArmazenamento.carrinho }).adicionar({
        produtoId: formato.produto().id, tamanho: formato.nomeTamanho(), acabamento: formato.nomeAcabamento(),
        arte: ARTE_DO_EDITOR, arquivo: nome, caminho, quantidade, previa,
      })
      location.href = `${BASE}?carrinho=1`
    })
  } catch {
    mostrarAviso('Não foi possível preparar a arte. Tente de novo.')
  }
}

// ---------- Atalhos de teclado ----------
async function copiar() {
  const lista = tela.selecionados()
  if (lista.length) areaTransferencia = await Promise.all(lista.map((o) => o.clone(PROPS_EXTRAS)))
}

async function colar() {
  if (!areaTransferencia.length) return
  const desloca = tela.tamanhoBase() * 0.03
  const copias = await Promise.all(areaTransferencia.map((o) => o.clone(PROPS_EXTRAS)))
  tela.canvas.discardActiveObject()
  copias.forEach((c) => { c.set({ left: c.left + desloca, top: c.top + desloca }); tela.canvas.add(c) })
  areaTransferencia = await Promise.all(copias.map((o) => o.clone(PROPS_EXTRAS))) // a próxima colagem sai deslocada de novo
  tela.manterGuiasNaFrente()
  tela.selecionarObjetos(copias)
  tela.registrar()
}

function configurarAtalhos(ferramentas) {
  let movendo = false
  document.addEventListener('keydown', (e) => {
    const digitando = e.target.closest?.('input, select, textarea, [contenteditable]') || tela.selecionado()?.isEditing
    const ctrl = e.ctrlKey || e.metaKey
    const tecla = e.key.toLowerCase()
    if (ctrl && tecla === 's') { e.preventDefault(); salvar(); return }
    if (digitando) return
    const acoes = {
      z: () => (e.shiftKey ? tela.refazer() : tela.desfazer()), y: () => tela.refazer(),
      d: () => tela.duplicar(), a: () => tela.selecionarTudo(), c: copiar, // Ctrl+V: evento "paste" (pode ser imagem de fora)
      x: async () => { await copiar(); tela.excluirSelecionado() },
      g: () => (e.shiftKey ? tela.desagrupar() : tela.agrupar()),
      '=': () => tela.zoom(tela.fatorZoom() * 1.25), '+': () => tela.zoom(tela.fatorZoom() * 1.25),
      '-': () => tela.zoom(tela.fatorZoom() / 1.25), 0: () => tela.zoom(1),
      ']': () => tela.ordenar(e.shiftKey ? 'frente' : 'acima'), '[': () => tela.ordenar(e.shiftKey ? 'tras' : 'abaixo'),
    }
    if (ctrl && acoes[tecla]) { e.preventDefault(); acoes[tecla](); return }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); tela.excluirSelecionado(); return }
    if (e.key === 'Escape') { tela.canvas.discardActiveObject(); tela.canvas.requestRenderAll(); ferramentas.escolher('selecionar'); return }
    const setas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    if (setas[e.key] && tela.selecionado()) {
      e.preventDefault()
      const passo = (e.shiftKey ? 10 : DESLOCAR_MM) * tela.area().unidadesPorMm
      const atual = tela.selecionado()
      atual.set({ left: atual.left + setas[e.key][0] * passo, top: atual.top + setas[e.key][1] * passo })
      atual.setCoords()
      tela.canvas.requestRenderAll()
      movendo = true
      propriedades.atualizar()
      return
    }
    if (!ctrl && !e.altKey && e.key.length === 1 && ferramentas.atalho(e.key)) e.preventDefault()
  })
  // Setas: um registro no histórico quando a tecla é solta (e não um por passo).
  document.addEventListener('keyup', (e) => { if (movendo && e.key.startsWith('Arrow')) { movendo = false; tela.registrar() } })
}

// ---------- Ações da barra de propriedades que outros módulos tratam ----------
const acoesExtras = {}

/** Ações de outros módulos (curvas, recorte, ajustes de imagem…). */
function registrarAcao(nome, fn) { acoesExtras[nome] = fn }

registrarAcao('curvatura', (valor) => {
  const o = tela.selecionado()
  if (!aplicarCurvatura(o, valor)) { mostrarAviso('A curva vale para texto de uma linha.'); return }
  tela.canvas.requestRenderAll()
  propriedades.atualizar()
})
registrarAcao('curvatura-fim', () => tela.registrar())
registrarAcao('booleana', async (operacao) => {
  try { await operacaoBooleana(tela, operacao) } catch (erro) { mostrarAviso(erro.message) }
})
registrarAcao('painel-imagem', () => paineis.abrir('imagem'))
registrarAcao('recortar', () => { paineis.abrir('imagem'); document.querySelectorAll('#painelImagem details')[1].open = true })
registrarAcao('nos', () => { alternarNos(tela); propriedades.atualizar() })
registrarAcao('curvas', async () => {
  try {
    if (typeof tela.selecionado()?.text !== 'string') { await formaEmCaminho(tela); alternarNos(tela); propriedades.atualizar(); return }
    await converterEmCurvas(tela)
    mostrarAviso('Texto convertido em curvas')
  } catch {
    mostrarAviso('Não foi possível converter este texto.')
  }
})

function aoAcao(acao) {
  if (acao === 'grade' || acao === 'encaixe') return tela.canvas.requestRenderAll()
  const [nome, valor] = acao.split(':')
  acoesExtras[nome]?.(valor)
}

// ---------- Início ----------
async function abrirInicial() {
  if (arteId && logado) {
    try {
      const arte = await abrirArte(arteId)
      porId('nomeArte').value = arte.nome
      const extra = arte.conteudo?.mania ?? {}
      formato.restaurar({ produtoId: extra.outro || !arte.produto_id ? OUTRO : arte.produto_id, tamanho: arte.tamanho, acabamento: extra.acabamento, outroProduto: extra.outroProduto })
      await carregarFontesNaTela(arte.conteudo)
      await tela.abrirProjeto(arte.conteudo, { larguraMm: Number(arte.largura_mm), alturaMm: Number(arte.altura_mm) })
      porId('statusSalvo').textContent = 'Aberta da sua conta'
      return
    } catch (erro) {
      mostrarAviso(erro.message)
      arteId = null
    }
  }
  const rascunho = parametros.has('nova') ? null : lerRascunho()
  if (rascunho?.projeto) {
    porId('nomeArte').value = rascunho.nome || 'Minha arte'
    formato.restaurar(rascunho)
    if (logado) arteId = rascunho.arteId ?? null
    await carregarFontesNaTela(rascunho.projeto)
    await tela.abrirProjeto(rascunho.projeto, formato.medidas())
    return
  }
  const tamanho = parametros.get('tamanho')
  formato.restaurar({ produtoId: parametros.get('produto') ?? undefined, tamanho: lerTamanhoLivre(tamanho) || tamanho ? tamanho : undefined })
  tela.definirTamanho(formato.medidas())
}

async function iniciar() {
  inserirIcones()
  const [catalogo, configuracoes, sessao] = await Promise.all([
    carregarCatalogo(), comLimite(lerConfiguracoes(), 8000).catch(() => CONFIGURACOES_PADRAO), comLimite(sessaoAtual(), 8000).catch(() => null), carregarFontesNaTela().catch(() => {}),
  ])
  definirPrecosVisiveis(configuracoes.exibir_precos)
  await import('../componentes/tema.js')
  const produtos = produtosDoEditor(catalogo.produtos)
  logado = Boolean(sessao)
  if (logado) equipe = ehEquipe(await comLimite(meuPerfil(), 8000).catch(() => null))
  const conta = porId('linhaConta')
  if (logado) {
    conta.href = `${BASE}conta/#artes`
    conta.querySelector('span').textContent = 'Minhas artes'
  } else {
    conta.href = `${BASE}entrar/?voltar=${encodeURIComponent(location.pathname + location.search)}`
  }
  const buscarProduto = (id) => catalogo.produtos.find((p) => p.id === id)

  tela = criarTela(porId('telaArte'), porId('molduraEditor'), aoMudarTela)
  formato = criarFormato({
    produtos,
    aoMudar: (_estado, tamanhoMudou) => {
      if (tamanhoMudou) tela.definirTamanho(formato.medidas())
      atualizarPedido()
      guardarRascunho()
    },
  })
  paineis = configurarPaineis(porId('dock'))
  configurarModo(() => propriedades?.atualizar())
  painelCor = criarPainelCor({ tela, elemento: porId('painelCor') })
  conferencia = criarConferencia({ tela, status: porId('statusQualidade'), relatorio: porId('relatorioQualidade'), aoAbrir: () => paineis.abrir('pedido'), icone })
  painelImagem = criarPainelImagem({ tela, elemento: porId('painelImagem'), aviso: mostrarAviso })
  efeitos = criarPainelEfeitos({ tela, elemento: porId('painelEfeitos') })
  camadas = criarCamadas({ tela, lista: porId('listaCamadas'), vazio: porId('semCamadas') })
  propriedades = criarBarraPropriedades({ tela, barra: porId('barraPropriedades'), opcoes, aoAcao })
  criarGuias({ tela, opcoes })
  criarReguas({ tela, reguaH: porId('reguaH'), reguaV: porId('reguaV'), status: porId('statusCursor') })
  const caneta = criarCaneta({ tela, corAtual: () => painelCor.corAtual() })
  criarCorte({ tela, elemento: porId('painelCorte'), aviso: mostrarAviso })
  criarBiblioteca({ tela, elemento: porId('painelBiblioteca'), formato, corAtual: () => painelCor.corAtual(), aviso: mostrarAviso, escapar: escaparHtml })
  ligarSaidaDosNos(tela.canvas)
  const ferramentas = criarFerramentas({
    caneta,
    tela, caixa: porId('caixaFerramentas'), menuFormas: porId('menuFormas'), moldura: porId('molduraEditor'),
    corAtual: () => painelCor.corAtual(),
    aoEscolherArquivo: (arquivo) => abrirArquivoNoEditor(tela, arquivo).catch((erro) => mostrarAviso(erro.message)),
  })
  tela.aoMudarVista(atualizarZoom)
  // Texto em curva: o arco acompanha o que a pessoa digita (várias linhas tiram a curva).
  tela.canvas.on('text:changed', ({ target }) => {
    if (!target.curvatura) return
    if (!aplicarCurvatura(target, target.curvatura)) aplicarCurvatura(target, 0)
    tela.canvas.requestRenderAll()
  })

  porId('desfazer').addEventListener('click', () => tela.desfazer())
  porId('refazer').addEventListener('click', () => tela.refazer())
  porId('zoomMais').addEventListener('click', () => tela.zoom(tela.fatorZoom() * 1.25))
  porId('zoomMenos').addEventListener('click', () => tela.zoom(tela.fatorZoom() / 1.25))
  porId('zoomAjustar').addEventListener('click', () => tela.zoom(1))
  porId('salvarArte').addEventListener('click', salvar)
  porId('adicionarCarrinho').addEventListener('click', () => concluir(buscarProduto))
  porId('quantidadeArte').addEventListener('input', atualizarPedido)
  porId('nomeArte').addEventListener('input', guardarRascunho)
  configurarExportar()
  configurarAtalhos(ferramentas)
  configurarTelaCheia({ botao: porId('telaCheia'), dialogo: porId('dialogoTelaCheia') })

  // Arrastar arquivos para a área de trabalho.
  const moldura = porId('molduraEditor')
  const aceita = (tipos) => ['Files', 'text/uri-list', 'text/html'].some((t) => tipos.includes(t))
  moldura.addEventListener('dragover', (e) => { if (aceita(e.dataTransfer.types)) { e.preventDefault(); moldura.classList.add('soltando') } })
  moldura.addEventListener('dragleave', () => moldura.classList.remove('soltando'))
  moldura.addEventListener('drop', (e) => {
    e.preventDefault()
    moldura.classList.remove('soltando')
    const abrir = (arquivo) => abrirArquivoNoEditor(tela, arquivo).catch((erro) => mostrarAviso(erro.message))
    if (e.dataTransfer.files.length) { [...e.dataTransfer.files].forEach(abrir); return }
    // Imagem arrastada de outra aba do navegador.
    const url = urlArrastada(e.dataTransfer)
    if (!url) return mostrarAviso('Arraste uma imagem ou um arquivo.')
    arquivoDaUrl(url).then(abrir, (erro) => mostrarAviso(erro.message))
  })
  // Colar imagem copiada (Ctrl+V com imagem na área de transferência).
  document.addEventListener('paste', (e) => {
    if (e.target.closest?.('input, textarea, [contenteditable]')) return
    if (tela.selecionado()?.isEditing) return
    const imagens = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'))
    if (!imagens.length) { colar(); return }
    e.preventDefault()
    imagens.forEach((f) => abrirArquivoNoEditor(tela, new File([f], f.name || 'imagem-colada.png', { type: f.type })).catch((erro) => mostrarAviso(erro.message)))
  })

  await abrirInicial()
  iniciado = true
  atualizarPedido()
  aoMudarTela()
  atualizarZoom()
}

iniciar()
