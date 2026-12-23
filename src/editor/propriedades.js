// Barra de propriedades (abaixo do topo), como a do Corel: muda conforme o que está selecionado.
// Nada selecionado: tamanho do documento, grade e encaixe. Objeto: posição e tamanho em cm, rotação, espelhar,
// opacidade, ordem, alinhar e agrupar. Texto: fonte, tamanho (pt), negrito, itálico, alinhamento e espaçamentos.
import { ActiveSelection, Group } from 'fabric'
import { escaparHtml } from '../utils/html.js'
import { icone } from '../componentes/icones.js'
import { CATEGORIAS, familiasDaCategoria, temNegrito, carregarFonte } from './fontes.js'
import { aplicarCurvatura } from './texto.js'
import { podeEditarNos } from './vetores.js'

const PT_EM_MM = 0.352778
const ehTexto = (o) => typeof o?.text === 'string'
const num = (v) => Number(String(v).replace(',', '.'))
const fmt = (v, casas = 1) => (Math.round(v * 10 ** casas) / 10 ** casas).toFixed(casas).replace('.', ',')

const botao = (acao, ic, titulo, extra = '') => `<button type="button" class="botao-prop" data-acao="${acao}" title="${escaparHtml(titulo)}" aria-label="${escaparHtml(titulo)}" ${extra}>${icone(ic, 'icone icone-p')}</button>`
const campo = (id, rotulo, sufixo, extra = '') => `<label class="campo-prop" title="${escaparHtml(rotulo)}"><span>${rotulo}</span><input data-prop="${id}" inputmode="decimal" ${extra}>${sufixo ? `<small>${sufixo}</small>` : ''}</label>`

/**
 * @param {object} p
 * @param {ReturnType<import('./tela.js').criarTela>} p.tela
 * @param {HTMLElement} p.barra
 * @param {{ grade: boolean, encaixe: boolean }} p.opcoes estado compartilhado de grade e encaixe
 * @param {(acao: string) => void} p.aoAcao ações que outros módulos tratam (curvas, recortar, painel de imagem…)
 */
export function criarBarraPropriedades({ tela, barra, opcoes, aoAcao }) {
  let assinatura = ''
  let proporcional = true

  function htmlDocumento() {
    const a = tela.area()
    return `
      <span class="prop-titulo">${icone('ruler', 'icone icone-p')}Documento</span>
      <span class="prop-info" data-info="documento">${a ? `${fmt(a.larguraMm / 10)} × ${fmt(a.alturaMm / 10)} cm + sangria` : ''}</span>
      <span class="separador-prop"></span>
      <button type="button" class="botao-prop alternar" data-acao="grade" aria-pressed="${opcoes.grade}" title="Mostrar grade de 1 cm">${icone('grid-3x3', 'icone icone-p')}<span>Grade</span></button>
      <button type="button" class="botao-prop alternar" data-acao="encaixe" aria-pressed="${opcoes.encaixe}" title="Encaixar nas guias e em outros objetos">${icone('magnet', 'icone icone-p')}<span>Encaixe</span></button>
      <span class="separador-prop"></span>
      ${botao('selecionar-tudo', 'square-dashed', 'Selecionar tudo (Ctrl+A)')}`
  }

  function htmlObjeto(o) {
    const varios = o instanceof ActiveSelection
    const grupo = o instanceof Group && !varios
    const texto = ehTexto(o)
    const imagem = o.isType?.('image')
    return `
      <div class="grupo-prop">
        ${campo('x', 'X', 'cm')}${campo('y', 'Y', 'cm')}
        ${campo('l', 'L', 'cm')}
        <button type="button" class="botao-prop alternar trava-proporcao" data-acao="proporcao" aria-pressed="${proporcional}" title="Manter proporção">${icone(proporcional ? 'lock' : 'lock-open', 'icone icone-p')}</button>
        ${campo('a', 'A', 'cm')}
        ${campo('angulo', '↻', '°')}
      </div>
      <div class="grupo-prop">
        ${botao('espelhar-h', 'flip-horizontal-2', 'Espelhar na horizontal')}${botao('espelhar-v', 'flip-vertical-2', 'Espelhar na vertical')}
        ${botao('frente', 'chevron-up', 'Trazer para a frente')}${botao('tras', 'chevron-down', 'Enviar para trás')}
      </div>
      <div class="grupo-prop">
        ${botao('alinhar:esquerda', 'align-horizontal-justify-start', varios ? 'Alinhar à esquerda' : 'Encostar na esquerda da área')}
        ${botao('alinhar:centro-h', 'align-horizontal-justify-center', 'Centralizar na horizontal')}
        ${botao('alinhar:direita', 'align-horizontal-justify-end', 'Alinhar à direita')}
        ${botao('alinhar:topo', 'align-vertical-justify-start', 'Alinhar no topo')}
        ${botao('alinhar:centro-v', 'align-vertical-justify-center', 'Centralizar na vertical')}
        ${botao('alinhar:base', 'align-vertical-justify-end', 'Alinhar na base')}
        ${varios ? botao('distribuir:h', 'align-horizontal-space-around', 'Distribuir na horizontal (3 ou mais)') + botao('distribuir:v', 'align-vertical-space-around', 'Distribuir na vertical (3 ou mais)') : ''}
      </div>
      ${texto ? `
      <div class="grupo-prop">
        <label class="campo-prop fonte-prop" title="Fonte"><span class="so-leitor">Fonte</span>
          <select data-prop="fonte">${CATEGORIAS.map((c) => `<optgroup label="${escaparHtml(c)}">${familiasDaCategoria(c).map((f) => `<option>${escaparHtml(f)}</option>`).join('')}</optgroup>`).join('')}</select></label>
        ${campo('pt', 'Tam.', 'pt')}
        <button type="button" class="botao-prop alternar" data-acao="negrito" title="Negrito (Ctrl+B)" aria-pressed="false">${icone('bold', 'icone icone-p')}</button>
        <button type="button" class="botao-prop alternar" data-acao="italico" title="Itálico (Ctrl+I)" aria-pressed="false">${icone('italic', 'icone icone-p')}</button>
        ${botao('texto:left', 'align-left', 'Texto à esquerda')}${botao('texto:center', 'align-center', 'Texto centralizado')}${botao('texto:right', 'align-right', 'Texto à direita')}
      </div>
      <div class="grupo-prop so-avancado">
        ${campo('espacamento', 'Letras', '', 'title="Espaçamento entre letras"')}
        ${campo('entrelinha', 'Linhas', '', 'title="Entrelinha"')}
        <label class="campo-prop curvatura-prop" title="Curvatura do texto"><span>Curva</span><input type="range" data-prop="curvatura" min="-100" max="100" step="1"></label>
        ${botao('curvas', 'spline', 'Converter em curvas')}
      </div>` : ''}
      ${varios ? `<div class="grupo-prop so-avancado">
        ${botao('booleana:unir', 'squares-unite', 'Unir formas')}${botao('booleana:intersecao', 'squares-intersect', 'Interseção')}
        ${botao('booleana:subtrair', 'squares-subtract', 'Subtrair (as de cima recortam a de baixo)')}${botao('booleana:excluir', 'squares-exclude', 'Excluir sobreposição')}
      </div>` : ''}
      ${!varios && !texto && !imagem && !grupo ? `<div class="grupo-prop so-avancado">
        ${podeEditarNos(o) ? `<button type="button" class="botao-prop alternar" data-acao="nos" aria-pressed="${Boolean(o.editandoNos)}" title="Editar nós (pontos e curvas)">${icone('pen-tool', 'icone icone-p')}<span>Nós</span></button>`
          : botao('curvas', 'spline', 'Converter em curvas (para editar os nós)')}
      </div>` : ''}
      ${imagem ? `<div class="grupo-prop">${botao('painel-imagem', 'sliders-horizontal', 'Ajustar imagem')}${botao('recortar', 'crop', 'Recortar imagem')}</div>` : ''}
      <div class="grupo-prop">
        ${varios ? `<button type="button" class="botao-prop" data-acao="agrupar" title="Agrupar (Ctrl+G)">${icone('group', 'icone icone-p')}<span>Agrupar</span></button>` : ''}
        ${grupo ? `<button type="button" class="botao-prop" data-acao="desagrupar" title="Desagrupar (Ctrl+Shift+G)">${icone('ungroup', 'icone icone-p')}<span>Desagrupar</span></button>` : ''}
        ${botao('duplicar', 'copy', 'Duplicar (Ctrl+D)')}
        ${botao('excluir', 'trash-2', 'Excluir (Delete)', 'data-perigo')}
      </div>`
  }

  /** Redesenha só quando o tipo de seleção muda; senão atualiza os valores (sem tirar o foco). */
  function atualizar() {
    const o = tela.selecionado()
    const nova = !o ? 'doc' : `${o.type}|${o instanceof ActiveSelection ? o.size() : 1}|${ehTexto(o)}|${Boolean(o.editandoNos)}`
    if (nova !== assinatura) {
      assinatura = nova
      barra.innerHTML = o ? htmlObjeto(o) : htmlDocumento()
    }
    preencher(o)
  }

  function definir(seletor, valor) {
    const el = barra.querySelector(seletor)
    if (el && document.activeElement !== el) el.value = valor
  }

  function preencher(o) {
    if (!o) {
      const a = tela.area()
      const info = barra.querySelector('[data-info="documento"]')
      if (info && a) info.textContent = `${fmt(a.larguraMm / 10)} × ${fmt(a.alturaMm / 10)} cm + sangria`
      return
    }
    const g = tela.geometria()
    definir('[data-prop="x"]', fmt(g.x))
    definir('[data-prop="y"]', fmt(g.y))
    definir('[data-prop="l"]', fmt(g.l))
    definir('[data-prop="a"]', fmt(g.a))
    definir('[data-prop="angulo"]', String(g.angulo))
    if (ehTexto(o)) {
      const u = tela.area().unidadesPorMm
      definir('[data-prop="fonte"]', o.fontFamily)
      definir('[data-prop="pt"]', fmt((o.fontSize * Math.abs(o.scaleY)) / u / PT_EM_MM, 0))
      definir('[data-prop="espacamento"]', String(Math.round(o.charSpacing ?? 0)))
      definir('[data-prop="entrelinha"]', fmt(o.lineHeight ?? 1.16, 2))
      definir('[data-prop="curvatura"]', String(o.curvatura ?? 0))
      const negrito = barra.querySelector('[data-acao="negrito"]')
      negrito?.setAttribute('aria-pressed', String(o.fontWeight === 'bold'))
      if (negrito) negrito.disabled = !temNegrito(o.fontFamily)
      barra.querySelector('[data-acao="italico"]')?.setAttribute('aria-pressed', String(o.fontStyle === 'italic'))
    }
  }

  /** Texto em curva: o arco acompanha a nova largura. */
  function recurvar() {
    const o = tela.selecionado()
    if (o?.curvatura) { aplicarCurvatura(o, o.curvatura); tela.canvas.requestRenderAll() }
  }

  barra.addEventListener('change', async (e) => {
    const prop = e.target.dataset.prop
    if (!prop) return
    const valor = num(e.target.value)
    const o = tela.selecionado()
    if (prop === 'fonte') {
      e.target.disabled = true
      try { await carregarFonte(e.target.value) } catch { /* sem a fonte: o navegador usa a padrão até carregar */ }
      e.target.disabled = false
    }
    if (['x', 'y', 'l', 'a', 'angulo'].includes(prop) && Number.isFinite(valor)) {
      tela.definirGeometria({ [prop]: valor }, proporcional)
    } else if (prop === 'fonte') {
      tela.alterar({ fontFamily: e.target.value, ...(temNegrito(e.target.value) ? {} : { fontWeight: 'normal' }) })
    } else if (prop === 'pt' && valor > 0 && o) {
      tela.alterar({ fontSize: (valor * PT_EM_MM * tela.area().unidadesPorMm) / Math.abs(o.scaleY) })
    } else if (prop === 'espacamento' && Number.isFinite(valor)) {
      tela.alterar({ charSpacing: Math.max(-200, Math.min(2000, valor)) })
    } else if (prop === 'entrelinha' && valor > 0) {
      tela.alterar({ lineHeight: Math.max(0.5, Math.min(4, valor)) })
    } else if (prop === 'curvatura') {
      aoAcao('curvatura-fim')
    }
    if (['fonte', 'pt', 'espacamento'].includes(prop)) recurvar()
    preencher(tela.selecionado())
  })
  barra.addEventListener('input', (e) => {
    if (e.target.dataset.prop === 'curvatura') aoAcao(`curvatura:${e.target.value}`)
  })
  barra.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('input')) e.target.dispatchEvent(new Event('change', { bubbles: true }))
    e.stopPropagation() // atalhos do editor não valem dentro da barra
  })

  barra.addEventListener('click', (e) => {
    const b = e.target.closest('[data-acao]')
    if (!b) return
    const [acao, arg] = b.dataset.acao.split(':')
    const o = tela.selecionado()
    switch (acao) {
      case 'grade': case 'encaixe':
        opcoes[acao] = !opcoes[acao]
        b.setAttribute('aria-pressed', String(opcoes[acao]))
        aoAcao(acao)
        break
      case 'proporcao':
        proporcional = !proporcional
        b.setAttribute('aria-pressed', String(proporcional))
        b.innerHTML = icone(proporcional ? 'lock' : 'lock-open', 'icone icone-p')
        break
      case 'espelhar-h': tela.espelhar('h'); break
      case 'espelhar-v': tela.espelhar('v'); break
      case 'frente': tela.ordenar('frente'); break
      case 'tras': tela.ordenar('tras'); break
      case 'alinhar': tela.alinhar(arg); break
      case 'distribuir': tela.distribuir(arg); break
      case 'negrito': tela.alterar({ fontWeight: o?.fontWeight === 'bold' ? 'normal' : 'bold' }); recurvar(); break
      case 'italico': tela.alterar({ fontStyle: o?.fontStyle === 'italic' ? 'normal' : 'italic' }); recurvar(); break
      case 'texto': tela.alterar({ textAlign: arg }); break
      case 'agrupar': tela.agrupar(); break
      case 'desagrupar': tela.desagrupar(); break
      case 'duplicar': tela.duplicar(); break
      case 'excluir': tela.excluirSelecionado(); break
      case 'selecionar-tudo': tela.selecionarTudo(); break
      default: aoAcao(b.dataset.acao)
    }
  })

  return { atualizar }
}
