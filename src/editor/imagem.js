// Painel "Imagem": ajustes (brilho, contraste, saturação, nitidez, desfoque, P&B, sépia, inverter), recorte,
// remover fundo liso, vetorizar (imagetracerjs) e colocar a imagem dentro de uma forma (máscara).
// Remover fundo complexo (pessoas, objetos) com IA fica de fora: as bibliotecas livres têm licença AGPL ou custo.
import { filters } from 'fabric'

const LADO_VETORIZAR_PX = 700
const AJUSTES_PADRAO = { brilho: 0, contraste: 0, saturacao: 0, nitidez: 0, desfoque: 0, pb: false, sepia: false, inverter: false }
const ehImagem = (o) => o?.isType?.('image')

/** Ajustes (números de -100 a 100 / 0 a 100) → filtros do Fabric. */
export function filtrosDosAjustes(a) {
  const lista = []
  if (a.brilho) lista.push(new filters.Brightness({ brightness: a.brilho / 200 }))
  if (a.contraste) lista.push(new filters.Contrast({ contrast: a.contraste / 150 }))
  if (a.saturacao) lista.push(new filters.Saturation({ saturation: a.saturacao / 100 }))
  if (a.nitidez) {
    const k = a.nitidez / 100
    lista.push(new filters.Convolute({ matrix: [0, -k, 0, -k, 1 + 4 * k, -k, 0, -k, 0] }))
  }
  if (a.desfoque) lista.push(new filters.Blur({ blur: a.desfoque / 200 }))
  if (a.pb) lista.push(new filters.Grayscale())
  if (a.sepia) lista.push(new filters.Sepia())
  if (a.inverter) lista.push(new filters.Invert())
  return lista
}

/**
 * Apaga o fundo liso: a partir das bordas, tira os pixels parecidos com a cor dos cantos (tolerância 0–100).
 * @param {ImageData} dados alterado no lugar
 */
export function removerFundoLiso(dados, tolerancia = 20) {
  const { width: l, height: a, data } = dados
  const cantos = [0, l - 1, (a - 1) * l, a * l - 1].map((i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]])
  const ref = [0, 1, 2].map((c) => cantos.map((p) => p[c]).sort((x, y) => x - y)[1]) // mediana dos cantos
  const limite = (tolerancia / 100) * 441 // distância máxima no cubo RGB
  const parecido = (i) => data[i * 4 + 3] > 0 && Math.hypot(data[i * 4] - ref[0], data[i * 4 + 1] - ref[1], data[i * 4 + 2] - ref[2]) <= limite
  const visto = new Uint8Array(l * a)
  const pilha = []
  const tentar = (x, y) => {
    const i = y * l + x
    if (!visto[i] && parecido(i)) { visto[i] = 1; pilha.push(i) }
  }
  for (let x = 0; x < l; x++) { tentar(x, 0); tentar(x, a - 1) }
  for (let y = 0; y < a; y++) { tentar(0, y); tentar(l - 1, y) }
  let removidos = 0
  while (pilha.length) {
    const i = pilha.pop()
    data[i * 4 + 3] = 0
    removidos++
    const x = i % l
    const y = (i - x) / l
    if (x > 0) tentar(x - 1, y)
    if (x < l - 1) tentar(x + 1, y)
    if (y > 0) tentar(x, y - 1)
    if (y < a - 1) tentar(x, y + 1)
  }
  return removidos
}

/**
 * Pixels da imagem. comAjustes: com os filtros aplicados e só a parte recortada (vetorizar);
 * sem: a imagem original inteira (remover fundo, que depois recebe os ajustes de novo).
 */
function pixelsDaImagem(o, { ladoMaximo = Infinity, comAjustes = true } = {}) {
  const el = comAjustes ? o.getElement() : (o.getOriginalElement?.() ?? o._originalElement ?? o.getElement())
  const total = { l: el.naturalWidth || el.width, a: el.naturalHeight || el.height }
  const corte = comAjustes ? { x: o.cropX || 0, y: o.cropY || 0, l: o.width, a: o.height } : { x: 0, y: 0, ...total }
  const fator = Math.min(1, ladoMaximo / Math.max(corte.l, corte.a))
  const tela = Object.assign(document.createElement('canvas'), { width: Math.round(corte.l * fator), height: Math.round(corte.a * fator) })
  const ctx = tela.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(el, corte.x, corte.y, corte.l, corte.a, 0, 0, tela.width, tela.height)
  return { tela, ctx, dados: ctx.getImageData(0, 0, tela.width, tela.height) }
}

export function criarPainelImagem({ tela, elemento, aviso }) {
  let temporizador
  elemento.innerHTML = `
    <p class="texto-suave texto-pequeno" data-sem-imagem>Selecione uma imagem. Para pôr a imagem dentro de uma forma, selecione as duas.</p>
    <div class="opcoes-cor oculto" data-mascara>
      <button type="button" class="btn btn-claro" data-acao-imagem="mascara">Colocar a imagem dentro da forma</button>
    </div>
    <div class="opcoes-cor oculto" data-com-imagem>
      <details open><summary>Ajustes</summary><div class="opcoes-cor">
        ${[['brilho', 'Brilho', -100], ['contraste', 'Contraste', -100], ['saturacao', 'Saturação', -100], ['nitidez', 'Nitidez', 0], ['desfoque', 'Desfoque', 0]]
          .map(([id, rotulo, min]) => `<label class="campo-linha">${rotulo}<input type="range" min="${min}" max="100" data-ajuste="${id}"><output data-saida-ajuste="${id}"></output></label>`).join('')}
        <div class="servicos-opcoes">
          ${[['pb', 'Preto e branco'], ['sepia', 'Sépia'], ['inverter', 'Inverter']].map(([id, rotulo]) => `<label class="caixa"><input type="checkbox" data-ajuste="${id}"><span>${rotulo}</span></label>`).join('')}
        </div>
        <button type="button" class="btn btn-claro" data-acao-imagem="zerar">Desfazer ajustes</button>
      </div></details>
      <details><summary>Recortar</summary><div class="opcoes-cor">
        ${[['esquerda', 'Esquerda'], ['direita', 'Direita'], ['topo', 'Topo'], ['base', 'Base']].map(([id, rotulo]) => `<label class="campo-linha">${rotulo}<input type="range" min="0" max="45" data-recorte="${id}"><output data-saida-recorte="${id}"></output></label>`).join('')}
      </div></details>
      <details><summary>Remover fundo liso</summary><div class="opcoes-cor">
        <p class="texto-suave texto-pequeno">Para logos e imagens com fundo de uma cor só (branco, por exemplo).</p>
        <label class="campo-linha">Tolerância<input type="range" min="2" max="60" value="18" id="toleranciaFundo"><output id="saidaToleranciaFundo">18</output></label>
        <button type="button" class="btn btn-claro" data-acao-imagem="fundo">Remover fundo</button>
      </div></details>
      <details><summary>Vetorizar</summary><div class="opcoes-cor">
        <p class="texto-suave texto-pequeno">Transforma a imagem em formas vetoriais (bom para logos simples). A imagem original fica escondida nas camadas.</p>
        <label class="campo-linha">Cores<input type="range" min="2" max="16" value="4" id="coresVetor"><output id="saidaCoresVetor">4</output></label>
        <button type="button" class="btn btn-claro" data-acao-imagem="vetorizar">Vetorizar</button>
      </div></details>
      <button type="button" class="btn btn-claro oculto" data-acao-imagem="tirar-mascara">Tirar a imagem da forma</button>
    </div>`

  const $ = (sel) => elemento.querySelector(sel)
  const imagemSelecionada = () => (ehImagem(tela.selecionado()) ? tela.selecionado() : null)
  const registrarDepois = () => { clearTimeout(temporizador); temporizador = setTimeout(() => tela.registrar(), 350) }

  function aplicarAjustes(o, ajustes) {
    o.set({ ajustes })
    o.filters = filtrosDosAjustes(ajustes)
    o.applyFilters()
    tela.canvas.requestRenderAll()
  }

  function aplicarRecorte(o, r) {
    const { width: W, height: H } = o.getOriginalSize()
    const centro = o.getCenterPoint()
    const pct = (v) => Math.max(0, Math.min(45, Number(v) || 0)) / 100
    o.set({ recorte: r, cropX: W * pct(r.esquerda), cropY: H * pct(r.topo), width: W * (1 - pct(r.esquerda) - pct(r.direita)), height: H * (1 - pct(r.topo) - pct(r.base)) })
    o.setPositionByOrigin(centro, 'center', 'center')
    o.setCoords()
    tela.canvas.requestRenderAll()
  }

  elemento.addEventListener('input', (e) => {
    const o = imagemSelecionada()
    if (e.target.id === 'toleranciaFundo') $('#saidaToleranciaFundo').textContent = e.target.value
    if (e.target.id === 'coresVetor') $('#saidaCoresVetor').textContent = e.target.value
    if (!o) return
    if (e.target.dataset.ajuste) {
      const ajustes = { ...AJUSTES_PADRAO, ...o.ajustes }
      ajustes[e.target.dataset.ajuste] = e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value)
      aplicarAjustes(o, ajustes)
      sincronizar(true)
      registrarDepois()
    }
    if (e.target.dataset.recorte) {
      const r = { esquerda: 0, direita: 0, topo: 0, base: 0, ...o.recorte, [e.target.dataset.recorte]: Number(e.target.value) }
      aplicarRecorte(o, r)
      sincronizar(true)
      registrarDepois()
    }
  })

  elemento.addEventListener('click', async (e) => {
    const acao = e.target.closest('[data-acao-imagem]')?.dataset.acaoImagem
    if (!acao) return
    try {
      if (acao === 'mascara') return colocarNaForma()
      const o = imagemSelecionada()
      if (!o) return
      if (acao === 'zerar') { aplicarAjustes(o, { ...AJUSTES_PADRAO }); tela.registrar(); sincronizar() }
      if (acao === 'fundo') await tirarFundo(o)
      if (acao === 'vetorizar') await vetorizar(o, e.target)
      if (acao === 'tirar-mascara') { o.set({ clipPath: null }); tela.canvas.requestRenderAll(); tela.registrar(); sincronizar() }
    } catch (erro) {
      aviso(erro.message || 'Não foi possível concluir.')
    }
  })

  async function tirarFundo(o) {
    const { tela: el, ctx, dados } = pixelsDaImagem(o, { comAjustes: false })
    const removidos = removerFundoLiso(dados, Number($('#toleranciaFundo').value))
    if (!removidos) throw new Error('Não achei fundo liso nas bordas desta imagem.')
    ctx.putImageData(dados, 0, 0)
    const centro = o.getCenterPoint()
    const largura = o.getScaledWidth()
    const recorte = o.recorte
    await o.setSrc(el.toDataURL('image/png'))
    if (recorte) aplicarRecorte(o, recorte)
    o.scaleToWidth(largura)
    o.filters = filtrosDosAjustes({ ...AJUSTES_PADRAO, ...o.ajustes })
    o.applyFilters()
    o.setPositionByOrigin(centro, 'center', 'center')
    o.setCoords()
    tela.canvas.requestRenderAll()
    tela.registrar()
    aviso('Fundo removido')
  }

  async function vetorizar(o, botao) {
    botao.disabled = true
    botao.textContent = 'Vetorizando…'
    try {
      const modulo = await import('imagetracerjs')
      const tracer = modulo.default ?? modulo
      const { dados } = pixelsDaImagem(o, { ladoMaximo: LADO_VETORIZAR_PX })
      const svg = tracer.imagedataToSVG(dados, {
        numberofcolors: Number($('#coresVetor').value), colorsampling: 2, ltres: 1, qtres: 1, pathomit: 8, roundcoords: 1, viewbox: true, strokewidth: 0, blurradius: 0,
      })
      const caixa = o.getBoundingRect()
      const grupo = await tela.adicionarSvg(svg, { nome: `${o.nome || 'Imagem'} (vetor)` })
      grupo.scaleToWidth(caixa.width)
      grupo.setPositionByOrigin(o.getCenterPoint(), 'center', 'center')
      grupo.setCoords()
      o.set({ visible: false })
      tela.canvas.requestRenderAll()
      tela.registrar()
      aviso('Imagem vetorizada. A original ficou escondida nas camadas.')
    } finally {
      botao.disabled = false
      botao.textContent = 'Vetorizar'
    }
  }

  /** Imagem + forma selecionadas: a forma vira máscara (clipPath) da imagem. */
  async function colocarNaForma() {
    const lista = tela.selecionados()
    const imagem = lista.find(ehImagem)
    const forma = lista.find((o) => o !== imagem && !ehImagem(o) && typeof o.text !== 'string')
    if (lista.length !== 2 || !imagem || !forma) throw new Error('Selecione uma imagem e uma forma.')
    tela.canvas.discardActiveObject()
    const mascara = await forma.clone()
    mascara.set({ absolutePositioned: true, fill: '#000', stroke: null, shadow: null, opacity: 1 })
    imagem.set({ clipPath: mascara })
    tela.canvas.remove(forma)
    tela.canvas.setActiveObject(imagem)
    tela.canvas.requestRenderAll()
    tela.registrar()
  }

  /** soValores: só atualiza as saídas (durante o arraste). */
  function sincronizar(soValores = false) {
    const o = imagemSelecionada()
    const lista = tela.selecionados()
    const podeMascarar = lista.length === 2 && lista.some(ehImagem) && lista.some((x) => !ehImagem(x) && typeof x.text !== 'string')
    $('[data-mascara]').classList.toggle('oculto', !podeMascarar)
    $('[data-sem-imagem]').classList.toggle('oculto', Boolean(o) || podeMascarar)
    $('[data-com-imagem]').classList.toggle('oculto', !o)
    if (!o) return
    const ajustes = { ...AJUSTES_PADRAO, ...o.ajustes }
    const recorte = { esquerda: 0, direita: 0, topo: 0, base: 0, ...o.recorte }
    for (const campo of elemento.querySelectorAll('[data-ajuste]')) {
      const v = ajustes[campo.dataset.ajuste]
      if (!soValores) { if (campo.type === 'checkbox') campo.checked = Boolean(v); else campo.value = v }
      const saida = elemento.querySelector(`[data-saida-ajuste="${campo.dataset.ajuste}"]`)
      if (saida) saida.textContent = v
    }
    for (const campo of elemento.querySelectorAll('[data-recorte]')) {
      if (!soValores) campo.value = recorte[campo.dataset.recorte]
      elemento.querySelector(`[data-saida-recorte="${campo.dataset.recorte}"]`).textContent = `${recorte[campo.dataset.recorte]}%`
    }
    $('[data-acao-imagem="tirar-mascara"]').classList.toggle('oculto', !o.clipPath)
  }

  return { sincronizar }
}

