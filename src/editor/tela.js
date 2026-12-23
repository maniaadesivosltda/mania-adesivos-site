// Área de desenho do editor (Fabric.js): fundo, guias de corte, objetos, seleção e histórico.
// A interface (botões e painéis) fica em src/paginas/criar-arte.js.
import { Canvas, IText, Rect, Circle, Line, FabricImage, loadSVGFromString, util } from 'fabric'
import { areaDeTrabalho, SANGRIA_MM, MARGEM_SEGURANCA_MM } from './medidas.js'
import { FONTE_PADRAO } from './fontes.js'

const LIMITE_HISTORICO = 40
const COR_GUIA_CORTE = '#e3111b'
const COR_GUIA_SEGURANCA = '#2a7de1'

/**
 * @param {HTMLCanvasElement} elemento
 * @param {HTMLElement} moldura elemento que define o espaço disponível na tela
 * @param {() => void} aoMudar chamado quando a arte ou a seleção mudam
 */
export function criarTela(elemento, moldura, aoMudar) {
  const canvas = new Canvas(elemento, { preserveObjectStacking: true, selectionColor: '#e3111b14', selectionBorderColor: '#e3111b' })
  let area = null
  let historico = []
  let restaurando = false

  // ---------- Fundo e guias ----------
  function fundo() {
    return canvas.getObjects().find((o) => o.papel === 'fundo')
  }

  function criarFundo(cor = '#ffffff') {
    return new Rect({
      left: 0, top: 0, originX: 'left', originY: 'top', width: area.largura, height: area.altura, fill: cor,
      selectable: false, evented: false, hoverCursor: 'default', papel: 'fundo',
    })
  }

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
    const linhas = [...retangulo(SANGRIA_MM, COR_GUIA_CORTE, [6, 4]), ...retangulo(SANGRIA_MM + MARGEM_SEGURANCA_MM, COR_GUIA_SEGURANCA, [2, 4])]
    linhas.forEach((l) => canvas.add(l))
  }

  function ajustarZoom() {
    if (!area) return
    const largura = moldura.clientWidth - 32
    const altura = moldura.clientHeight - 32
    const escala = Math.max(0.05, Math.min(largura / area.largura, altura / area.altura))
    canvas.setDimensions({ width: Math.floor(area.largura * escala), height: Math.floor(area.altura * escala) })
    canvas.setZoom(escala)
    canvas.requestRenderAll()
  }
  new ResizeObserver(ajustarZoom).observe(moldura)

  /** Troca o tamanho da área; os objetos são reposicionados proporcionalmente. */
  function definirTamanho(medidas) {
    const anterior = area
    area = areaDeTrabalho(medidas)
    if (anterior) {
      const fx = area.largura / anterior.largura
      const fy = area.altura / anterior.altura
      const f = Math.min(fx, fy)
      canvas.getObjects().filter((o) => !o.papel).forEach((o) => {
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

  // ---------- Histórico (desfazer) ----------
  const estado = () => JSON.stringify(canvas.toObject(['papel']))
  function registrar() {
    if (restaurando) return
    historico.push(estado())
    if (historico.length > LIMITE_HISTORICO) historico.shift()
    aoMudar()
  }

  async function carregarEstado(json) {
    restaurando = true
    await canvas.loadFromJSON(json)
    canvas.getObjects().filter((o) => o.papel === 'fundo').forEach((o) => o.set({ selectable: false, evented: false, hoverCursor: 'default' }))
    desenharGuias()
    restaurando = false
    canvas.requestRenderAll()
  }

  async function desfazer() {
    if (historico.length < 2) return
    historico.pop()
    await carregarEstado(historico[historico.length - 1])
    aoMudar()
  }

  canvas.on('object:modified', registrar)
  canvas.on('text:editing:exited', registrar)
  canvas.on('selection:created', aoMudar)
  canvas.on('selection:updated', aoMudar)
  canvas.on('selection:cleared', aoMudar)

  // ---------- Objetos ----------
  const tamanhoBase = () => Math.min(area.largura, area.altura)

  function inserir(objeto) {
    canvas.add(objeto)
    canvas.viewportCenterObject(objeto)
    objeto.setCoords()
    canvas.setActiveObject(objeto)
    canvas.requestRenderAll()
    registrar()
  }

  const adicionarTexto = () => inserir(new IText('Seu texto', {
    fontFamily: FONTE_PADRAO, fontWeight: 'bold', fontSize: tamanhoBase() * 0.12, fill: '#292a2d', originX: 'center', originY: 'center',
  }))
  const adicionarRetangulo = () => inserir(new Rect({
    width: tamanhoBase() * 0.4, height: tamanhoBase() * 0.25, rx: 0, fill: '#e3111b', originX: 'center', originY: 'center',
  }))
  const adicionarCirculo = () => inserir(new Circle({ radius: tamanhoBase() * 0.15, fill: '#292a2d', originX: 'center', originY: 'center' }))

  /** SVG continua vetorial; PNG/JPG/WEBP entram como imagem. */
  async function adicionarImagem(arquivo) {
    if (arquivo.type === 'image/svg+xml') {
      const { objects, options } = await loadSVGFromString(await arquivo.text())
      const grupo = util.groupSVGElements(objects.filter(Boolean), options)
      grupo.scaleToWidth(tamanhoBase() * 0.5)
      grupo.set({ originX: 'center', originY: 'center' })
      return inserir(grupo)
    }
    const url = await new Promise((ok, falha) => {
      const leitor = new FileReader()
      leitor.onload = () => ok(leitor.result)
      leitor.onerror = falha
      leitor.readAsDataURL(arquivo)
    })
    const imagem = await FabricImage.fromURL(url)
    imagem.scaleToWidth(tamanhoBase() * 0.5)
    imagem.set({ originX: 'center', originY: 'center' })
    inserir(imagem)
  }

  const selecionado = () => canvas.getActiveObject() ?? null

  function excluirSelecionado() {
    const objetos = canvas.getActiveObjects()
    if (!objetos.length || selecionado()?.isEditing) return
    objetos.forEach((o) => canvas.remove(o))
    canvas.discardActiveObject()
    canvas.requestRenderAll()
    registrar()
  }

  async function duplicar() {
    const atual = selecionado()
    if (!atual) return
    const copia = await atual.clone(['papel'])
    copia.set({ left: atual.left + tamanhoBase() * 0.04, top: atual.top + tamanhoBase() * 0.04 })
    canvas.discardActiveObject()
    if (copia.type === 'activeselection') {
      copia.canvas = canvas
      copia.forEachObject((o) => canvas.add(o))
      copia.setCoords()
    } else {
      canvas.add(copia)
    }
    canvas.setActiveObject(copia)
    canvas.requestRenderAll()
    registrar()
  }

  function ordenar(paraFrente) {
    const atual = selecionado()
    if (!atual) return
    if (paraFrente) {
      canvas.bringObjectToFront(atual)
      canvas.getObjects().filter((o) => o.papel === 'guia').forEach((g) => canvas.bringObjectToFront(g))
    } else {
      canvas.sendObjectToBack(atual)
      const f = fundo()
      if (f) canvas.sendObjectToBack(f)
    }
    canvas.requestRenderAll()
    registrar()
  }

  function centralizar() {
    const atual = selecionado()
    if (!atual) return
    canvas.viewportCenterObject(atual)
    atual.setCoords()
    canvas.requestRenderAll()
    registrar()
  }

  /** Altera propriedades do objeto selecionado (cor, fonte…) ou a cor do fundo. */
  function alterar(propriedades) {
    const atual = selecionado()
    if (!atual) return
    const alvos = atual.type === 'activeselection' ? atual.getObjects() : [atual]
    alvos.forEach((o) => o.set(propriedades))
    canvas.requestRenderAll()
    registrar()
  }

  function corDoFundo(cor) {
    fundo()?.set({ fill: cor })
    canvas.requestRenderAll()
    registrar()
  }

  /** Miniatura JPG para a lista "Minhas artes". */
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
    definirTamanho,
    /** Projeto em JSON (sem guias), para salvar. */
    projeto: () => canvas.toObject(['papel']),
    async abrirProjeto(json, medidas) {
      area = areaDeTrabalho(medidas)
      await carregarEstado(json)
      if (!fundo()) { canvas.add(criarFundo()); canvas.sendObjectToBack(fundo()) }
      ajustarZoom()
      historico = []
      registrar()
    },
    temConteudo: () => canvas.getObjects().some((o) => !o.papel),
    selecionado, adicionarTexto, adicionarRetangulo, adicionarCirculo, adicionarImagem,
    excluirSelecionado, duplicar, ordenar, centralizar, alterar, corDoFundo,
    corAtualDoFundo: () => fundo()?.fill ?? '#ffffff',
    desfazer, podeDesfazer: () => historico.length > 1,
    previa,
  }
}
