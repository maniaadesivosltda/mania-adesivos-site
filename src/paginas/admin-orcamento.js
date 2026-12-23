// Painel: seção "Orçamento" (só admin). Edita os serviços do formulário de orçamento do site:
// nome, ícone, se aparece, categorias (ex.: tipo de veículo), partes com tamanhos prontos,
// quantidade (prontas, mínima e máxima) e campo extra. Quem valida de verdade é o banco.
import { escaparHtml } from '../utils/html.js'
import { icone } from '../componentes/icones.js'
import { ICONES_ORCAMENTO } from '../config/icones-orcamento.js'
import { limparConfigOrcamento, textoTamanho } from '../servicos/orcamento.js'

const e = escaparHtml

/** <select> de ícone com a prévia ao lado. */
const seletorIcone = (valor, rotulo = 'Ícone') => {
  const grupos = {}
  for (const item of Object.entries(ICONES_ORCAMENTO)) (grupos[item[1].grupo] ??= []).push(item)
  return `
  <label class="orc-icone" title="${e(rotulo)}">
    <span class="orc-icone-previa" data-previa>${icone(`o-${valor || 'outro'}`)}</span>
    <select data-campo="icone" aria-label="${e(rotulo)}">${Object.entries(grupos).map(([grupo, itens]) => `
      <optgroup label="${e(grupo)}">${itens.map(([id, i]) => `<option value="${e(id)}"${id === valor ? ' selected' : ''}>${e(i.nome)}</option>`).join('')}</optgroup>`).join('')}
    </select>
  </label>`
}

const botaoRemover = (rotulo) => `<button type="button" class="btn-icone-admin" data-remover aria-label="${e(rotulo)}">${icone('x', 'icone icone-p')}</button>`

const linhaCategoria = (o = { nome: '', icone: 'outro' }) => `
  <div class="orc-linha" data-categoria>${seletorIcone(o.icone)}
    <input data-campo="nome" maxlength="40" value="${e(o.nome)}" placeholder="Ex.: SUV" aria-label="Nome da opção">${botaoRemover('Remover opção')}</div>`

const linhaTamanho = (t = { nome: '', largura: '', altura: '' }) => `
  <div class="orc-linha orc-tamanho" data-tamanho>
    <input data-campo="nome" maxlength="40" value="${e(t.nome)}" placeholder="Nome (ex.: Porta inteira)" aria-label="Nome do tamanho">
    <input data-campo="largura" inputmode="decimal" value="${e(t.largura)}" placeholder="Larg." aria-label="Largura em cm">
    <span aria-hidden="true">×</span>
    <input data-campo="altura" inputmode="decimal" value="${e(t.altura)}" placeholder="Alt." aria-label="Altura em cm">
    <small>cm</small>${botaoRemover('Remover tamanho')}</div>`

const blocoParte = (p = { nome: '', icone: 'outro', tamanhos: [] }) => `
  <div class="orc-parte" data-parte>
    <div class="orc-linha">${seletorIcone(p.icone)}
      <input data-campo="nome" maxlength="60" value="${e(p.nome)}" placeholder="Ex.: Portas" aria-label="Nome da parte">${botaoRemover('Remover parte')}</div>
    <div class="orc-tamanhos" data-lista="tamanhos">${p.tamanhos.map(linhaTamanho).join('')}</div>
    <button type="button" class="btn-texto" data-adicionar="tamanho">${icone('plus', 'icone icone-p')}Tamanho pronto</button>
  </div>`

/** Lista dos serviços (cartões). */
export function htmlSecaoOrcamento(areas) {
  const servicos = areas.filter((a) => a.grupo === 'sob-medida')
  return `
    <div class="admin-orc-topo">
      <p class="admin-resumo">Serviços do formulário de orçamento do site. Defina o ícone, as categorias (ex.: tipo de veículo), onde aplicar com tamanhos prontos e a quantidade.</p>
      <button type="button" class="btn" data-editar-servico="">${icone('plus', 'icone icone-p')}Novo serviço</button>
    </div>
    <div class="admin-orc-lista">${servicos.map((s) => {
      const c = s.orcamento ?? {}
      const resumo = [
        c.categorias?.opcoes?.length && `${c.categorias.opcoes.length} ${e(c.categorias.rotulo.toLowerCase())}`,
        c.partes?.length && `${c.partes.length} partes · ${c.partes.reduce((n, p) => n + p.tamanhos.length, 0)} tamanhos`,
        c.quantidade && `quantidade ${c.quantidade.minimo}–${c.quantidade.maximo.toLocaleString('pt-BR')}`,
        c.medidaLivre && 'medida livre',
      ].filter(Boolean).join(' · ')
      return `
      <button type="button" class="admin-orc-cartao${s.ativo === false ? ' inativo' : ''}" data-editar-servico="${e(s.id)}">
        <span class="admin-orc-icone">${icone(`o-${s.icone || 'outro'}`)}</span>
        <span><b>${e(s.nome)}</b><small>${resumo || 'Sem campos extras'}</small></span>
        ${s.ativo === false ? '<span class="etiqueta etiqueta-recusado">Oculto</span>' : ''}
        ${icone('chevron-right', 'icone icone-p')}
      </button>`
    }).join('')}</div>`
}

/** Conteúdo da janela de edição de um serviço (novo quando servico é null). */
export function htmlEditorServico(servico) {
  const s = servico ?? { id: '', nome: '', icone: 'outro', ativo: true, orcamento: {} }
  const c = s.orcamento ?? {}
  const q = c.quantidade
  return `
    <div class="dialogo-topo">
      <div><h2 id="tituloDialogoAdmin">${s.id ? 'Editar serviço' : 'Novo serviço'}</h2><p>O que aparece no formulário de orçamento do site.</p></div>
      <button type="button" class="btn-fechar" data-fechar aria-label="Fechar">${icone('x')}</button>
    </div>
    <form class="dialogo-corpo orc-editor" id="formServicoOrcamento" data-id="${e(s.id)}" novalidate>
      <div class="estado-erro oculto" id="erroServicoOrcamento" role="alert"></div>
      <div class="orc-linha orc-cabeca">${seletorIcone(s.icone, 'Ícone do serviço')}
        <label class="campo">Nome do serviço<input name="nome" required minlength="2" maxlength="80" value="${e(s.nome)}"></label></div>
      <label class="admin-opcao orc-ativo"><span><b>Aparece no formulário</b><small>Desligado, o serviço some do site (os orçamentos antigos continuam).</small></span>
        <input type="checkbox" role="switch" class="interruptor" name="ativo"${s.ativo !== false ? ' checked' : ''}></label>

      <fieldset class="orc-grupo"><legend>Categorias <small>(opcional, ex.: tipo de veículo)</small></legend>
        <label class="campo">Título da pergunta<input name="rotuloCategorias" maxlength="40" value="${e(c.categorias?.rotulo ?? '')}" placeholder="Ex.: Tipo de veículo"></label>
        <div data-lista="categorias">${(c.categorias?.opcoes ?? []).map(linhaCategoria).join('')}</div>
        <button type="button" class="btn-texto" data-adicionar="categoria">${icone('plus', 'icone icone-p')}Opção</button>
      </fieldset>

      <fieldset class="orc-grupo"><legend>Onde aplicar e tamanhos prontos</legend>
        <p class="texto-suave texto-pequeno">O cliente marca as partes e escolhe um tamanho pronto, outra medida ou "a medir". Sem partes, aparece um campo livre de medidas.</p>
        <div data-lista="partes">${(c.partes ?? []).map(blocoParte).join('')}</div>
        <button type="button" class="btn btn-claro" data-adicionar="parte">${icone('plus', 'icone icone-p')}Parte</button>
      </fieldset>

      <fieldset class="orc-grupo"><legend>Quantidade</legend>
        <label class="admin-opcao"><span><b>Perguntar a quantidade</b><small>Quantidades prontas e um campo para outra, entre o mínimo e o máximo.</small></span>
          <input type="checkbox" role="switch" class="interruptor" name="temQuantidade"${q ? ' checked' : ''}></label>
        <div class="orc-quantidade${q ? '' : ' oculto'}" id="camposQuantidade">
          <label class="campo">Pergunta<input name="rotuloQuantidade" maxlength="40" value="${e(q?.rotulo ?? 'Quantidade')}"></label>
          <label class="campo">Quantidades prontas <small>(separe por vírgula)</small><input name="opcoesQuantidade" value="${e((q?.opcoes ?? [1, 2, 5, 10]).join(', '))}" placeholder="100, 250, 500"></label>
          <div class="linha-2">
            <label class="campo">Mínima<input name="minimo" type="number" min="1" step="1" value="${e(q?.minimo ?? 1)}"></label>
            <label class="campo">Máxima<input name="maximo" type="number" min="1" step="1" value="${e(q?.maximo ?? 100)}"></label>
          </div>
        </div>
      </fieldset>

      <fieldset class="orc-grupo"><legend>Campo extra <small>(opcional, ex.: modelo do veículo)</small></legend>
        <div class="linha-2">
          <label class="campo">Pergunta<input name="rotuloExtra" maxlength="40" value="${e(c.extra?.rotulo ?? '')}" placeholder="Ex.: Modelo e ano"></label>
          <label class="campo">Exemplo<input name="exemploExtra" maxlength="80" value="${e(c.extra?.exemplo ?? '')}" placeholder="Ex.: Fiat Fiorino 2020"></label>
        </div>
      </fieldset>

      <div class="orc-previa" id="previaServicoOrcamento"></div>
      <button class="btn btn-largo" type="submit">${icone('check', 'icone icone-p')}Salvar serviço</button>
    </form>`
}

/** Lê a janela de edição e devolve { id, nome, icone, ativo, orcamento } já limpo. */
export function lerEditorServico(form) {
  const campo = (el, nome) => el.querySelector(`[data-campo="${nome}"]`)?.value ?? ''
  const numero = (v) => Number(String(v).replace(',', '.'))
  const config = {
    categorias: {
      rotulo: form.rotuloCategorias.value,
      opcoes: [...form.querySelectorAll('[data-categoria]')].map((l) => ({ nome: campo(l, 'nome'), icone: campo(l, 'icone') })),
    },
    partes: [...form.querySelectorAll('[data-parte]')].map((p) => ({
      nome: campo(p.querySelector('.orc-linha'), 'nome'),
      icone: campo(p.querySelector('.orc-linha'), 'icone'),
      tamanhos: [...p.querySelectorAll('[data-tamanho]')].map((t) => ({ nome: campo(t, 'nome'), largura: numero(campo(t, 'largura')), altura: numero(campo(t, 'altura')) })),
    })),
    quantidade: form.temQuantidade.checked ? {
      rotulo: form.rotuloQuantidade.value,
      opcoes: form.opcoesQuantidade.value.split(/[,;\s]+/).map((n) => Number(n.replace(/\./g, ''))).filter(Boolean),
      minimo: Number(form.minimo.value),
      maximo: Number(form.maximo.value),
    } : null,
    extra: { rotulo: form.rotuloExtra.value, exemplo: form.exemploExtra.value },
  }
  return {
    id: form.dataset.id || null,
    nome: form.nome.value.trim(),
    icone: campo(form.querySelector('.orc-cabeca'), 'icone'),
    ativo: form.ativo.checked,
    orcamento: limparConfigOrcamento(config),
  }
}

/** Resumo do que o cliente vai ver (atualiza enquanto edita). */
function desenharPrevia(form) {
  const { orcamento: c } = lerEditorServico(form)
  const itens = [
    c.categorias && `<li><b>${e(c.categorias.rotulo)}:</b> ${c.categorias.opcoes.map((o) => e(o.nome)).join(', ')}</li>`,
    ...(c.partes ?? []).map((p) => `<li><b>${e(p.nome)}:</b> ${p.tamanhos.length ? p.tamanhos.map((t) => e(textoTamanho(t))).join(', ') : 'outra medida ou a medir'}</li>`),
    c.medidaLivre && '<li>Campo livre de medidas</li>',
    c.quantidade && `<li><b>${e(c.quantidade.rotulo)}:</b> ${c.quantidade.opcoes.join(', ') || '—'} ou outra (de ${c.quantidade.minimo} a ${c.quantidade.maximo})</li>`,
    c.extra && `<li><b>${e(c.extra.rotulo)}</b> (campo de texto)</li>`,
  ].filter(Boolean)
  form.querySelector('#previaServicoOrcamento').innerHTML = `<small>O cliente vai ver</small><ul>${itens.join('')}</ul>`
}

/** Liga os botões de adicionar/remover e a prévia. aoSalvar(servico) devolve uma Promise. */
export function ligarEditorServico(form, aoSalvar) {
  const adicionar = { categoria: linhaCategoria, parte: blocoParte, tamanho: linhaTamanho }
  form.addEventListener('click', (ev) => {
    const alvo = ev.target.closest('[data-adicionar], [data-remover]')
    if (!alvo) return
    if (alvo.dataset.remover !== undefined) {
      alvo.closest('[data-tamanho], [data-categoria], [data-parte]').remove()
    } else {
      const tipo = alvo.dataset.adicionar
      const lista = tipo === 'tamanho' ? alvo.closest('[data-parte]').querySelector('[data-lista="tamanhos"]') : form.querySelector(`[data-lista="${tipo === 'categoria' ? 'categorias' : 'partes'}"]`)
      lista.insertAdjacentHTML('beforeend', adicionar[tipo]())
      lista.lastElementChild.querySelector('input')?.focus()
    }
    desenharPrevia(form)
  })
  form.addEventListener('change', (ev) => {
    if (ev.target.dataset.campo === 'icone') ev.target.closest('.orc-icone').querySelector('[data-previa]').innerHTML = icone(`o-${ev.target.value}`)
    if (ev.target.name === 'temQuantidade') form.querySelector('#camposQuantidade').classList.toggle('oculto', !ev.target.checked)
    desenharPrevia(form)
  })
  form.addEventListener('input', () => desenharPrevia(form))
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault()
    const erro = form.querySelector('#erroServicoOrcamento')
    erro.classList.add('oculto')
    if (!form.reportValidity()) return
    const botao = form.querySelector('[type=submit]')
    botao.disabled = true
    try {
      await aoSalvar(lerEditorServico(form))
    } catch (falha) {
      erro.textContent = falha.message
      erro.classList.remove('oculto')
      botao.disabled = false
    }
  })
  desenharPrevia(form)
}
