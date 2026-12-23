// Área de desenho do editor (Fabric.js): fundo, guias de corte, zoom, objetos, camadas, alinhamento,
// medidas em cm e histórico (desfazer/refazer). A interface fica em src/paginas/criar-arte.js e src/editor/*.
import { Canvas, IText, Rect, FabricImage, ActiveSelection, Group, Line, loadSVGFromString, util } from 'fabric'
import { areaDeTrabalho, SANGRIA_MM, MARGEM_SEGURANCA_MM } from './medidas.js'
import { FONTE_PADRAO } from './fontes.js'

const LIMITE_HISTORICO = 60
const COR_GUIA_CORTE = '#e3111b'
const COR_GUIA_SEGURANCA = '#2a7de1'
const FOLGA_PALCO = 48 // px em volta da arte dentro da área de rolagem
/** Propriedades próprias que vão junto no projeto salvo. */
export const PROPS_EXTRAS = ['papel', 'nome', 'bloqueado', 'curvatura', 'corte', 'ajustes', 'recorte']
const NOMES = {
  'i-text': 'Texto', text: 'Texto', textbox: 'Texto', rect: 'Retângulo', circle: 'Círculo', ellipse: 'Elipse',
  triangle: 'Triângulo', polygon: 'Polígono', polyline: 'Linha', line: 'Linha', path: 'Forma', image: 'Imagem', group: 'Grupo',
}

/**
 * @param {HTMLCanvasElement} elemento
 * @param {HTMLElement} moldura área com rolagem onde a arte fica (o zoom acima de "ajustar" rola)
 * @param {() => void} aoMudar arte ou seleção mudaram
 */
export function criarTela(elemento, moldura, aoMudar) {
  const canvas = new Canvas(elemento, {
    preserveObjectStacking: true, selectionColor: '#e3111b14', selectionBorderColor: '#e3111b', stopContextMenu: true, fireRightClick: true,
  })
  let area = null
  let fator = 1 // zoom relativo ao "ajustar à tela"
  let historico = []
  let refeitos = []
  let restaurando = false
  const ouvintesVista = new Set()

  // ---------- Fundo e guias ----------
  const fundo = () => canvas.getObjects().find((o) => o.papel === 'fundo')
  const objetos = () => canvas.getObjects().filter((o) => !o.papel)

  const criarFundo = (cor = '#ffffff') => new Rect({
    left: 0, top: 0, originX: 'left', originY: 'top', width: area.largura, height: area.altura, fill: cor,
    selectable: false, evented: false, hoverCursor: 'default', papel: 'fundo',
  })

  function desenharGuias() {
    canvas.getObjects().filter((o) => o.papel === 'guia').forEach((o) => canvas.remove(o))
    const u = area.unidadesPorMm
    const retangulo = (recuoMm, cor, tracejado) => {
      const r = recuoMm * u
      const pontos = [[r, r, area.largura - r, r], [area.largura - r, r, area.largura - r, area.altura - r],
        [area.largura - r, area.altura - r, r, area.altura - r], [r, area.altura - r, r, r]]
      return pontos.map((p) => new Line(p, {
        stroke: cor, strokeWidth: 1, strokeDashArray: tracejado, strokeUniform: true, selectable: false, evented: false,
        excludeFromExport: true, objectCaching: false, papel: 'guia',
      }))
    }
    ;[...retangulo(SANGRIA_MM, COR_GUIA_CORTE, [6, 4]), ...retangulo(SANGRIA_MM + MARGEM_SEGURANCA_MM, COR_GUIA_SEGURANCA, [2, 4])]
      .forEach((l) => canvas.add(l))
  }

  // ---------- Zoom e rolagem ----------
  function escalaAjuste() {
    const largura = moldura.clientWidth - FOLGA_PALCO * 2
    const altura = moldura.clientHeight - FOLGA_PALCO * 2
    return Math.max(0.02, Math.min(largura / area.largura, altura / area.altura))
  }
  const escala = () => escalaAjuste() * fator

  function ajustarZoom() {
    if (!area) return
    const e = escala()
    canvas.setDimensions({ width: Math.max(1, Math.round(area.largura * e)), height: Math.max(1, Math.round(area.altura * e)) })
    canvas.setZoom(e)
    canvas.requestRenderAll()
    ouvintesVista.forEach((fn) => fn())
  }
  new ResizeObserver(ajustarZoom).observe(moldura)
  moldura.addEventListener('scroll', () => ouvintesVista.forEach((fn) => fn()), { passive: true })

  /** Zoom em relação ao "ajustar à tela" (1). Mantém o ponto central visível. */
  function zoom(novo) {
    const centroX = (moldura.scrollLeft + moldura.clientWidth / 2) / moldura.scrollWidth
    const centroY = (moldura.scrollTop + moldura.clientHeight / 2) / moldura.scrollHeight
    fator = Math.min(16, Math.max(0.1, novo))
    ajustarZoom()
    moldura.scrollLeft = centroX * moldura.scrollWidth - moldura.clientWidth / 2
    moldura.scrollTop = centroY * moldura.scrollHeight - moldura.clientHeight / 2
  }

  /** Pixels de tela por milímetro real e posição da linha de corte na tela (para as réguas). */
  function vista() {
    const r = canvas.lowerCanvasEl.getBoundingClientRect()
    const pxPorMm = area ? escala() * area.unidadesPorMm : 1
    return { pxPorMm, corteX: r.left + SANGRIA_MM * pxPorMm, corteY: r.top + SANGRIA_MM * pxPorMm, percentual: Math.round((pxPorMm / (96 / 25.4)) * 100) }
  }

  // Ctrl + roda do mouse: zoom.
  moldura.addEventListener('wheel', (e) => {
    if (!e.ctrlKey && !e.metaKey) return
    e.preventDefault()
    zoom(fator * (e.deltaY < 0 ? 1.15 : 1 / 1.15))
  }, { passive: false })

  /** Troca o tamanho da área; os objetos são reposicionados proporcionalmente. */
  function definirTamanho(medidas) {
    const anterior = area
    area = areaDeTrabalho(medidas)
    if (anterior) {
      const fx = area.largura / anterior.largura
      const fy = area.altura / anterior.altura
      const f = Math.min(fx, fy)
      objetos().forEach((o) => {
        o.set({ left: o.left * fx, top: o.top * fy, scaleX: o.scaleX * f, scaleY: o.scaleY * f })
        o.setCoords()
      })
      fundo()?.set({ width: area.largura, height: area.altura })
    } else {
      canvas.add(criarFundo())
    }
    desenharGuias()
    ajustarZoom()
    registrar()
  }

  // ---------- Histórico ----------
  const estado = () => JSON.stringify(canvas.toObject(PROPS_EXTRAS))
  function registrar() {
    if (restaurando) return
    historico.push(estado())
    if (historico.length > LIMITE_HISTORICO) historico.shift()
    refeitos = []
    aoMudar()
  }

  /** Depois de carregar um projeto: fundo fixo e camadas travadas sem seleção. */
  function prepararObjetos() {
    for (const o of canvas.getObjects()) {
      if (o.papel === 'fundo') o.set({ selectable: false, evented: false, hoverCursor: 'default' })
      else if (!o.papel) o.set({ selectable: !o.bloqueado, evented: !o.bloqueado })
    }
  }

  async function carregarEstado(json) {
    restaurando = true
    await canvas.loadFromJSON(json)
    prepararObjetos()
    desenharGuias()
    restaurando = false
    canvas.requestRenderAll()
  }

  async function desfazer() {
    if (historico.length < 2) return
    refeitos.push(historico.pop())
    await carregarEstado(historico[historico.length - 1])
    aoMudar()
  }

  async function refazer() {
    if (!refeitos.length) return
    const proximo = refeitos.pop()
    historico.push(proximo)
    await carregarEstado(proximo)
    aoMudar()
  }

  canvas.on('object:modified', registrar)
  canvas.on('text:editing:exited', registrar)
  canvas.on('path:created', (e) => { e.path.set({ nome: 'Desenho livre' }); registrar() })
  canvas.on('selection:created', aoMudar)
  canvas.on('selection:updated', aoMudar)
  canvas.on('selection:cleared', aoMudar)
  canvas.on('object:moving', aoMudar)
  canvas.on('object:scaling', aoMudar)
  canvas.on('object:rotating', aoMudar)

  // ---------- Inserir ----------
  const tamanhoBase = () => Math.min(area.largura, area.altura)

  function inserir(objeto, { centralizar = true } = {}) {
    canvas.add(objeto)
    if (centralizar) canvas.centerObject(objeto)
    objeto.setCoords()
    manterGuiasNaFrente()
    canvas.setActiveObject(objeto)
    canvas.requestRenderAll()
    registrar()
    return objeto
  }

  /** Modelo pronto: troca o conteúdo da arte (fica o fundo) por estes objetos, num passo só do histórico. */
  function aplicarModelo(objetos, corFundo) {
    canvas.discardActiveObject()
    canvas.getObjects().filter((o) => !['fundo', 'guia'].includes(o.papel)).forEach((o) => canvas.remove(o))
    if (corFundo) fundo()?.set({ fill: corFundo })
    objetos.forEach((o) => { canvas.add(o); o.setCoords() })
    manterGuiasNaFrente()
    canvas.requestRenderAll()
    registrar()
  }

  const adicionarTexto = (texto = 'Seu texto') => inserir(new IText(texto, {
    fontFamily: FONTE_PADRAO, fontWeight: 'bold', fontSize: tamanhoBase() * 0.12, fill: '#292a2d', originX: 'center', originY: 'center',
  }))

  /** fabrica(tamanhoBase) → objeto Fabric (ver formas.js). */
  const adicionarForma = (fabrica) => inserir(fabrica(tamanhoBase()))

  async function adicionarSvg(texto, { largura = 0.5, nome = '' } = {}) {
    const { objects, options } = await loadSVGFromString(texto)
    const grupo = util.groupSVGElements(objects.filter(Boolean), options)
    grupo.scaleToWidth(tamanhoBase() * largura)
    grupo.set({ originX: 'center', originY: 'center', ...(nome ? { nome } : {}) })
    return inserir(grupo)
  }

  /** SVG continua vetorial; PNG/JPG/WEBP entram como imagem. */
  async function adicionarImagem(arquivo) {
    const nome = arquivo.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 40)
    if (arquivo.type === 'image/svg+xml') return adicionarSvg(await arquivo.text(), { nome })
    const url = await new Promise((ok, falha) => {
      const leitor = new FileReader()
      leitor.onload = () => ok(leitor.result)
      leitor.onerror = falha
      leitor.readAsDataURL(arquivo)
    })
    return adicionarImagemUrl(url, nome)
  }

  async function adicionarImagemUrl(url, nome = 'Imagem') {
    const imagem = await FabricImage.fromURL(url)
    imagem.scaleToWidth(tamanhoBase() * 0.5)
    imagem.set({ originX: 'center', originY: 'center', nome })
    return inserir(imagem)
  }

  // ---------- Seleção e camadas ----------
  const selecionado = () => canvas.getActiveObject() ?? null
  const selecionados = () => canvas.getActiveObjects()

  /** Do mais à frente para o mais atrás: { indice, tipo, nome, ativo, visivel, bloqueado }. */
  function elementos() {
    const ativos = new Set(selecionados())
    return objetos().map((o, indice) => {
      const tipo = String(o.type).toLowerCase()
      const texto = typeof o.text === 'string' ? o.text.replace(/\s+/g, ' ').trim().slice(0, 30) : ''
      return { indice, tipo, nome: o.nome || texto || NOMES[tipo] || 'Elemento', ativo: ativos.has(o), visivel: o.visible !== false, bloqueado: Boolean(o.bloqueado) }
    }).reverse()
  }

  function selecionarObjetos(lista) {
    canvas.discardActiveObject()
    const validos = lista.filter((o) => o && o.visible !== false && !o.bloqueado)
    if (validos.length === 1) canvas.setActiveObject(validos[0])
    else if (validos.length > 1) canvas.setActiveObject(new ActiveSelection(validos, { canvas }))
    canvas.requestRenderAll()
    aoMudar()
  }

  /** Clique na lista de camadas; com "somar" (Shift/Ctrl) entra ou sai da seleção. */
  function selecionarElemento(indice, somar = false) {
    const alvo = objetos()[indice]
    if (!alvo) return
    if (!somar) return selecionarObjetos([alvo])
    const atuais = selecionados()
    selecionarObjetos(atuais.includes(alvo) ? atuais.filter((o) => o !== alvo) : [...atuais, alvo])
  }
  const selecionarTudo = () => selecionarObjetos(objetos())

  function alternarVisivel(indice) {
    const o = objetos()[indice]
    if (!o) return
    o.set({ visible: o.visible === false })
    if (!o.visible) canvas.discardActiveObject()
    canvas.requestRenderAll()
    registrar()
  }

  function alternarBloqueio(indice) {
    const o = objetos()[indice]
    if (!o) return
    o.set({ bloqueado: !o.bloqueado })
    o.set({ selectable: !o.bloqueado, evented: !o.bloqueado })
    if (o.bloqueado && selecionados().includes(o)) canvas.discardActiveObject()
    canvas.requestRenderAll()
    registrar()
  }

  function renomear(indice, nome) {
    const o = objetos()[indice]
    if (!o) return
    o.set({ nome: String(nome).trim().slice(0, 40) })
    registrar()
  }

  function manterGuiasNaFrente() {
    canvas.getObjects().filter((o) => o.papel === 'guia').forEach((g) => canvas.bringObjectToFront(g))
  }

  /** Move a camada "de" (índice de baixo para cima) para a posição "para". */
  function moverCamada(de, para) {
    const lista = objetos()
    const o = lista[de]
    if (!o || de === para) return
    const base = canvas.getObjects().indexOf(fundo()) + 1 // logo acima do fundo
    canvas.moveObjectTo(o, base + Math.max(0, Math.min(lista.length - 1, para)))
    manterGuiasNaFrente()
    canvas.requestRenderAll()
    registrar()
  }

  // ---------- Ações sobre a seleção ----------
  function excluirSelecionado() {
    const lista = selecionados()
    if (!lista.length || selecionado()?.isEditing) return
    canvas.discardActiveObject()
    lista.forEach((o) => canvas.remove(o))
    canvas.requestRenderAll()
    registrar()
  }

  async function duplicar() {
    const atual = selecionado()
    if (!atual) return
    const desloca = tamanhoBase() * 0.04
    const originais = atual instanceof ActiveSelection ? atual.getObjects() : [atual]
    canvas.discardActiveObject()
    const copias = await Promise.all(originais.map((o) => o.clone(PROPS_EXTRAS)))
    copias.forEach((c) => { c.set({ left: c.left + desloca, top: c.top + desloca }); canvas.add(c) })
    manterGuiasNaFrente()
    selecionarObjetos(copias)
    registrar()
  }

  /** frente | tras | acima | abaixo */
  function ordenar(direcao) {
    const alvos = selecionados()
    if (!alvos.length) return
    for (const o of alvos) {
      if (direcao === 'frente') canvas.bringObjectToFront(o)
      if (direcao === 'tras') canvas.sendObjectToBack(o)
      if (direcao === 'acima') canvas.bringObjectForward(o)
      if (direcao === 'abaixo') canvas.sendObjectBackwards(o)
    }
    const f = fundo()
    if (f) canvas.sendObjectToBack(f)
    manterGuiasNaFrente()
    canvas.requestRenderAll()
    registrar()
  }

  /** Altera a seleção (todos os objetos dela). registrarNoHistorico=false durante arrastes de controle. */
  function alterar(propriedades, registrarNoHistorico = true) {
    const atual = selecionado()
    if (!atual) return
    const alvos = atual instanceof ActiveSelection ? atual.getObjects() : [atual]
    alvos.forEach((o) => { o.set(propriedades); o.setCoords() })
    atual.setCoords()
    canvas.requestRenderAll()
    if (registrarNoHistorico) registrar()
    else aoMudar()
  }

  function espelhar(eixo) {
    const atual = selecionado()
    if (!atual) return
    const chave = eixo === 'h' ? 'flipX' : 'flipY'
    atual.set({ [chave]: !atual[chave] })
    canvas.requestRenderAll()
    registrar()
  }

  // ---------- Alinhar e distribuir ----------
  /** Retângulo da área final (sem sangria), em unidades da tela. */
  function areaFinal() {
    const s = SANGRIA_MM * area.unidadesPorMm
    return { left: s, top: s, width: area.largura - 2 * s, height: area.altura - 2 * s }
  }

  function moverCaixa(o, dx, dy) {
    o.set({ left: o.left + dx, top: o.top + dy })
    o.setCoords()
  }

  /** esquerda | centro-h | direita | topo | centro-v | base. Um objeto alinha na página; vários, entre si. */
  function alinhar(tipo) {
    const lista = selecionados()
    if (!lista.length) return
    const varios = lista.length > 1
    canvas.discardActiveObject() // coordenadas absolutas
    const caixas = lista.map((o) => o.getBoundingRect())
    let ref = areaFinal()
    if (varios) {
      const l = Math.min(...caixas.map((c) => c.left))
      const t = Math.min(...caixas.map((c) => c.top))
      ref = { left: l, top: t, width: Math.max(...caixas.map((c) => c.left + c.width)) - l, height: Math.max(...caixas.map((c) => c.top + c.height)) - t }
    }
    lista.forEach((o, i) => {
      const c = caixas[i]
      const dx = { esquerda: ref.left - c.left, 'centro-h': ref.left + ref.width / 2 - (c.left + c.width / 2), direita: ref.left + ref.width - (c.left + c.width) }[tipo] ?? 0
      const dy = { topo: ref.top - c.top, 'centro-v': ref.top + ref.height / 2 - (c.top + c.height / 2), base: ref.top + ref.height - (c.top + c.height) }[tipo] ?? 0
      moverCaixa(o, dx, dy)
    })
    selecionarObjetos(lista)
    registrar()
  }

  /** Espaços iguais entre 3 ou mais objetos (eixo h ou v). */
  function distribuir(eixo) {
    const lista = selecionados()
    if (lista.length < 3) return
    canvas.discardActiveObject()
    const pos = eixo === 'h' ? 'left' : 'top'
    const tam = eixo === 'h' ? 'width' : 'height'
    const itens = lista.map((o) => ({ o, c: o.getBoundingRect() })).sort((a, b) => a.c[pos] - b.c[pos])
    const inicio = itens[0].c[pos]
    const fim = itens.at(-1).c[pos] + itens.at(-1).c[tam]
    const espaco = (fim - inicio - itens.reduce((s, i) => s + i.c[tam], 0)) / (itens.length - 1)
    let cursor = inicio
    for (const { o, c } of itens) {
      moverCaixa(o, eixo === 'h' ? cursor - c.left : 0, eixo === 'v' ? cursor - c.top : 0)
      cursor += c[tam] + espaco
    }
    selecionarObjetos(lista)
    registrar()
  }

  function agrupar() {
    const lista = selecionados()
    if (lista.length < 2) return
    canvas.discardActiveObject()
    const posicao = Math.min(...lista.map((o) => canvas.getObjects().indexOf(o)))
    lista.forEach((o) => canvas.remove(o))
    const grupo = new Group(lista, { nome: 'Grupo' })
    canvas.insertAt(posicao, grupo)
    canvas.setActiveObject(grupo)
    canvas.requestRenderAll()
    registrar()
  }

  function desagrupar() {
    const grupo = selecionado()
    if (!(grupo instanceof Group) || grupo instanceof ActiveSelection) return
    const posicao = canvas.getObjects().indexOf(grupo)
    canvas.discardActiveObject()
    canvas.remove(grupo)
    const itens = grupo.removeAll()
    itens.forEach((o, i) => canvas.insertAt(posicao + i, o))
    selecionarObjetos(itens)
    registrar()
  }

  function centralizar() {
    const atual = selecionado()
    if (!atual) return
    const r = areaFinal()
    const c = atual.getBoundingRect()
    moverCaixa(atual, r.left + r.width / 2 - (c.left + c.width / 2), r.top + r.height / 2 - (c.top + c.height / 2))
    canvas.requestRenderAll()
    registrar()
  }

  // ---------- Medidas em cm (a partir da linha de corte) ----------
  const cmParaUnidades = (cm) => cm * 10 * area.unidadesPorMm
  const unidadesParaCm = (u) => u / area.unidadesPorMm / 10

  function geometria() {
    const atual = selecionado()
    if (!atual) return null
    const c = atual.getBoundingRect()
    const s = SANGRIA_MM * area.unidadesPorMm
    return { x: unidadesParaCm(c.left - s), y: unidadesParaCm(c.top - s), l: unidadesParaCm(c.width), a: unidadesParaCm(c.height), angulo: Math.round(atual.angle ?? 0) }
  }

  /** Define X, Y, largura, altura (cm) e ângulo da seleção. proporcional: mantém a proporção. */
  function definirGeometria({ x, y, l, a, angulo }, proporcional = true) {
    const atual = selecionado()
    if (!atual) return
    if (Number.isFinite(angulo)) { atual.rotate(angulo); atual.setCoords() }
    let c = atual.getBoundingRect()
    const fx = l > 0 ? cmParaUnidades(l) / c.width : null
    const fy = a > 0 ? cmParaUnidades(a) / c.height : null
    if (fx || fy) {
      const sx = proporcional ? (fx ?? fy) : (fx ?? 1)
      const sy = proporcional ? (fx ?? fy) : (fy ?? 1)
      atual.set({ scaleX: atual.scaleX * sx, scaleY: atual.scaleY * sy })
      atual.setCoords()
      c = atual.getBoundingRect()
    }
    const s = SANGRIA_MM * area.unidadesPorMm
    const dx = Number.isFinite(x) ? cmParaUnidades(x) + s - c.left : 0
    const dy = Number.isFinite(y) ? cmParaUnidades(y) + s - c.top : 0
    moverCaixa(atual, dx, dy)
    canvas.requestRenderAll()
    registrar()
  }

  // ---------- Fundo e prévia ----------
  function corDoFundo(cor, registrarNoHistorico = true) {
    fundo()?.set({ fill: cor })
    canvas.requestRenderAll()
    if (registrarNoHistorico) registrar()
  }

  /** Miniatura JPG (lista "Minhas artes", carrinho). */
  function previa(larguraPx = 240) {
    const guias = canvas.getObjects().filter((o) => o.papel === 'guia')
    guias.forEach((g) => g.set({ visible: false }))
    canvas.discardActiveObject()
    const url = canvas.toDataURL({ format: 'jpeg', quality: 0.75, multiplier: larguraPx / canvas.getWidth() })
    guias.forEach((g) => g.set({ visible: true }))
    canvas.requestRenderAll()
    return url
  }

  return {
    canvas,
    area: () => area,
    escala,
    definirTamanho,
    projeto: () => canvas.toObject(PROPS_EXTRAS),
    async abrirProjeto(json, medidas) {
      area = areaDeTrabalho(medidas)
      await carregarEstado(json)
      if (!fundo()) { canvas.add(criarFundo()); canvas.sendObjectToBack(fundo()) }
      fundo().set({ width: area.largura, height: area.altura })
      desenharGuias()
      ajustarZoom()
      historico = []
      refeitos = []
      registrar()
    },
    temConteudo: () => objetos().some((o) => o.visible !== false),
    objetos,
    // inserir
    aplicarModelo, inserir, adicionarTexto, adicionarForma, adicionarImagem, adicionarImagemUrl, adicionarSvg, tamanhoBase,
    // seleção e camadas
    selecionado, selecionados, selecionarObjetos, selecionarElemento, selecionarTudo, elementos,
    alternarVisivel, alternarBloqueio, renomear, moverCamada, manterGuiasNaFrente,
    // ações
    excluirSelecionado, duplicar, ordenar, centralizar, alterar, espelhar, alinhar, distribuir, agrupar, desagrupar,
    geometria, definirGeometria, areaFinal, cmParaUnidades, unidadesParaCm,
    corDoFundo, corAtualDoFundo: () => fundo()?.fill ?? '#ffffff', fundo,
    // histórico
    registrar, desfazer, refazer, podeDesfazer: () => historico.length > 1, podeRefazer: () => refeitos.length > 0,
    // vista
    zoom, fatorZoom: () => fator, vista, aoMudarVista: (fn) => ouvintesVista.add(fn), ajustarZoom,
    previa,
  }
}
