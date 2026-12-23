// Painel "Cor": preenchimento (sólido, degradê ou nenhum), contorno (cor, espessura em mm, tracejado) e fundo.
// O seletor de cor fica sempre aberto (componentes/seletor-cor.js).
import { Gradient } from 'fabric'
import { criarSeletorCor } from '../componentes/seletor-cor.js'
import { escaparHtml } from '../utils/html.js'

export const CORES = ['#292a2d', '#000000', '#ffffff', '#e3111b', '#f90101', '#ff7a00', '#f4b400', '#25d366', '#2a7de1', '#7b3fe4', '#ff4fa3', '#8b5a2b']
const ehDegrade = (fill) => fill instanceof Gradient || fill?.type === 'linear' || fill?.type === 'radial'

/** Coordenadas (0–1) de um degradê linear com o ângulo dado (graus). */
export function coordenadasDoAngulo(graus) {
  const r = (graus * Math.PI) / 180
  const dx = Math.cos(r) / 2
  const dy = Math.sin(r) / 2
  const arred = (v) => Math.round(v * 1000) / 1000
  return { x1: arred(0.5 - dx), y1: arred(0.5 - dy), x2: arred(0.5 + dx), y2: arred(0.5 + dy) }
}

export function criarPainelCor({ tela, elemento }) {
  let aba = 'fundo'
  let paradaAtiva = 0 // qual cor do degradê o seletor edita
  let temporizador

  elemento.innerHTML = `
    <div class="abas-cor" role="tablist">
      <button type="button" role="tab" data-aba="preenchimento">Preenchimento</button>
      <button type="button" role="tab" data-aba="contorno">Contorno</button>
      <button type="button" role="tab" data-aba="fundo">Fundo</button>
    </div>
    <p class="texto-suave texto-pequeno oculto" id="corSemSelecao">Selecione um elemento para mudar a cor dele.</p>
    <div class="opcoes-cor" id="opcoesPreenchimento">
      <div class="segmentado" role="group" aria-label="Tipo de preenchimento">
        <button type="button" data-tipo="solido">Sólido</button><button type="button" data-tipo="degrade">Degradê</button><button type="button" data-tipo="nenhum">Nenhum</button>
      </div>
      <div class="degrade-controles oculto" id="controlesDegrade">
        <div class="paradas" role="group" aria-label="Cores do degradê">
          <button type="button" data-parada="0" aria-label="Primeira cor"></button>
          <span class="barra-degrade" aria-hidden="true"></span>
          <button type="button" data-parada="1" aria-label="Segunda cor"></button>
        </div>
        <label class="campo-linha">Ângulo<input type="range" min="0" max="359" id="anguloDegrade"><output id="valorAnguloDegrade"></output></label>
        <label class="caixa"><input type="checkbox" id="degradeRadial"><span>Circular (do centro para fora)</span></label>
      </div>
    </div>
    <div class="opcoes-cor oculto" id="opcoesContorno">
      <label class="campo-linha">Espessura<input type="number" id="espessuraContorno" min="0" max="50" step="0.1" inputmode="decimal"><small>mm</small></label>
      <label class="caixa"><input type="checkbox" id="contornoTracejado"><span>Tracejado</span></label>
    </div>
    <div class="paleta" id="paletaCor">${CORES.map((c) => `<button type="button" style="--cor:${c}" data-cor="${c}" aria-label="Cor ${escaparHtml(c)}"></button>`).join('')}</div>
    <div id="seletorCor"></div>`

  const $ = (sel) => elemento.querySelector(sel)
  const seletor = criarSeletorCor($('#seletorCor'), { aoMudar: (cor) => aplicarCor(cor, false), rotulo: 'Cor' })

  // Grava no histórico só quando a pessoa para de arrastar.
  function registrarDepois() {
    clearTimeout(temporizador)
    temporizador = setTimeout(() => tela.registrar(), 350)
  }

  const alvo = () => tela.selecionado()
  const objetosAlvo = () => tela.selecionados()

  function degradeDe(o) { return ehDegrade(o?.fill) ? o.fill : null }

  function novoDegrade(cores, angulo, radial) {
    return new Gradient(radial
      ? { type: 'radial', gradientUnits: 'percentage', coords: { x1: 0.5, y1: 0.5, r1: 0, x2: 0.5, y2: 0.5, r2: 0.5 }, colorStops: [{ offset: 0, color: cores[0] }, { offset: 1, color: cores[1] }] }
      : { type: 'linear', gradientUnits: 'percentage', coords: coordenadasDoAngulo(angulo), colorStops: [{ offset: 0, color: cores[0] }, { offset: 1, color: cores[1] }] })
  }

  const coresDoDegrade = (g) => [g.colorStops[0]?.color ?? '#ffffff', g.colorStops.at(-1)?.color ?? '#000000']
  const anguloDoDegrade = (g) => {
    if (g.type !== 'linear') return Number($('#anguloDegrade').value) || 0
    const { x1, y1, x2, y2 } = g.coords
    return Math.round(((Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI + 360) % 360)
  }

  function aplicarCor(cor, imediato = true) {
    if (aba === 'fundo') { tela.corDoFundo(cor, imediato); if (!imediato) registrarDepois(); return }
    if (!alvo()) return
    if (aba === 'contorno') {
      objetosAlvo().forEach((o) => { if (!o.stroke || !o.strokeWidth) o.set({ strokeWidth: espessuraEmUnidades(o, 0.5) }); o.set({ stroke: cor }) })
      tela.alterar({}, imediato)
    } else {
      const g = degradeDe(alvo())
      if (g) {
        const cores = coresDoDegrade(g)
        cores[paradaAtiva] = cor
        tela.alterar({ fill: novoDegrade(cores, anguloDoDegrade(g), g.type === 'radial') }, imediato)
      } else {
        tela.alterar({ fill: cor }, imediato)
      }
    }
    if (!imediato) registrarDepois()
    sincronizar()
  }

  const escalaMedia = (o) => ((Math.abs(o.scaleX) + Math.abs(o.scaleY)) / 2) || 1
  const espessuraEmUnidades = (o, mm) => (mm * tela.area().unidadesPorMm) / escalaMedia(o)
  const espessuraEmMm = (o) => (o.strokeWidth * escalaMedia(o)) / tela.area().unidadesPorMm

  function definirTipo(tipo) {
    const o = alvo()
    if (!o) return
    const atual = typeof o.fill === 'string' ? o.fill : '#e3111b'
    if (tipo === 'solido') tela.alterar({ fill: degradeDe(o) ? coresDoDegrade(degradeDe(o))[0] : atual === '' ? '#e3111b' : atual })
    if (tipo === 'degrade') tela.alterar({ fill: novoDegrade([atual || '#e3111b', '#292a2d'], 0, false) })
    if (tipo === 'nenhum') tela.alterar({ fill: '' })
    paradaAtiva = 0
    sincronizar()
  }

  elemento.addEventListener('click', (e) => {
    const b = e.target.closest('[data-aba], [data-tipo], [data-parada], [data-cor]')
    if (!b) return
    if (b.dataset.aba) { aba = b.dataset.aba; sincronizar() }
    if (b.dataset.tipo) definirTipo(b.dataset.tipo)
    if (b.dataset.parada) { paradaAtiva = Number(b.dataset.parada); sincronizar() }
    if (b.dataset.cor) aplicarCor(b.dataset.cor)
  })
  $('#anguloDegrade').addEventListener('input', (e) => {
    const g = degradeDe(alvo())
    if (!g) return
    tela.alterar({ fill: novoDegrade(coresDoDegrade(g), Number(e.target.value), false) }, false)
    $('#degradeRadial').checked = false
    $('#valorAnguloDegrade').textContent = `${e.target.value}°`
    registrarDepois()
  })
  $('#degradeRadial').addEventListener('change', (e) => {
    const g = degradeDe(alvo())
    if (g) tela.alterar({ fill: novoDegrade(coresDoDegrade(g), anguloDoDegrade(g), e.target.checked) })
  })
  $('#espessuraContorno').addEventListener('change', (e) => {
    const mm = Math.max(0, Math.min(50, Number(String(e.target.value).replace(',', '.')) || 0))
    objetosAlvo().forEach((o) => o.set({ strokeWidth: espessuraEmUnidades(o, mm), stroke: mm ? (o.stroke || '#292a2d') : null }))
    tela.alterar({})
  })
  $('#contornoTracejado').addEventListener('change', (e) => {
    objetosAlvo().forEach((o) => o.set({ strokeDashArray: e.target.checked ? [o.strokeWidth * 3, o.strokeWidth * 2] : null }))
    tela.alterar({})
  })

  /** Atualiza o painel a partir da seleção (chamado a cada mudança da tela). */
  function sincronizar() {
    const o = alvo()
    if (!o && aba !== 'fundo') aba = 'fundo'
    elemento.querySelectorAll('[data-aba]').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.aba === aba))
      b.disabled = b.dataset.aba !== 'fundo' && !o
    })
    $('#corSemSelecao').classList.toggle('oculto', Boolean(o) || aba === 'fundo')
    $('#opcoesPreenchimento').classList.toggle('oculto', aba !== 'preenchimento')
    $('#opcoesContorno').classList.toggle('oculto', aba !== 'contorno')
    let cor = '#ffffff'
    if (aba === 'fundo') cor = tela.corAtualDoFundo()
    else if (aba === 'contorno') {
      cor = o.stroke || '#292a2d'
      if (document.activeElement !== $('#espessuraContorno')) $('#espessuraContorno').value = o.stroke && o.strokeWidth ? espessuraEmMm(o).toFixed(1) : '0'
      $('#contornoTracejado').checked = Boolean(o.strokeDashArray?.length)
    } else {
      const g = degradeDe(o)
      const tipo = g ? 'degrade' : o.fill ? 'solido' : 'nenhum'
      elemento.querySelectorAll('[data-tipo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tipo === tipo)))
      $('#controlesDegrade').classList.toggle('oculto', !g)
      if (g) {
        const cores = coresDoDegrade(g)
        elemento.querySelectorAll('[data-parada]').forEach((b) => {
          b.style.setProperty('--cor', cores[Number(b.dataset.parada)])
          b.setAttribute('aria-pressed', String(Number(b.dataset.parada) === paradaAtiva))
        })
        $('.barra-degrade').style.background = `linear-gradient(90deg, ${cores[0]}, ${cores[1]})`
        $('#anguloDegrade').value = anguloDoDegrade(g)
        $('#valorAnguloDegrade').textContent = `${anguloDoDegrade(g)}°`
        $('#degradeRadial').checked = g.type === 'radial'
        cor = cores[paradaAtiva]
      } else {
        cor = typeof o.fill === 'string' && o.fill ? o.fill : '#ffffff'
      }
    }
    if (typeof cor === 'string' && cor.startsWith('#')) seletor.definir(cor)
  }

  return {
    sincronizar,
    /** Cor de preenchimento atual (para o desenho livre e o texto novo). */
    corAtual: () => (typeof alvo()?.fill === 'string' && alvo().fill) || '#292a2d',
    mostrarAba(nome) { aba = nome; sincronizar() },
  }
}
