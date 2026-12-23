// Painel: seção "Produtos do editor" (só admin). Para cada produto: se aparece no "Crie sua arte",
// tamanhos prontos, materiais (com o multiplicador do preço) e os limites do tamanho personalizado.
// Quem valida de verdade é o banco (salvar_produto_editor).
import { escaparHtml } from '../utils/html.js'
import { icone } from '../componentes/icones.js'
import { medidasDoTamanho } from '../editor/medidas.js'
import { validarProdutoEditor } from '../servicos/produtos-editor.js'

const e = escaparHtml
const fatorTexto = (f) => String(f ?? 1).replace('.', ',')

const linhaOpcao = (tipo, o = { nome: '', fator: 1 }) => `
  <div class="orc-linha prod-opcao" data-opcao="${tipo}">
    <input data-campo="nome" maxlength="40" value="${e(o.nome)}" placeholder="${tipo === 'tamanho' ? 'Ex.: 10 × 10 cm' : 'Ex.: Vinil fosco'}" aria-label="Nome">
    <label class="prod-fator">× <input data-campo="fator" inputmode="decimal" value="${e(fatorTexto(o.fator))}" aria-label="Multiplicador do preço"></label>
    <button type="button" class="btn-icone-admin" data-remover aria-label="Remover">${icone('x', 'icone icone-p')}</button>
  </div>`

/** Lista de produtos da seção. */
export function htmlSecaoProdutos(produtos, categorias) {
  const nomeCategoria = (id) => categorias.find((c) => c.id === id)?.nome ?? ''
  return `
    <p class="prod-intro">Tamanhos, materiais e tamanho personalizado de cada produto no <b>Crie sua arte</b> e na loja.
      O multiplicador (×) muda o preço base: 1 = preço base, 1,5 = 50% a mais. Escreva os tamanhos como "10 × 10 cm" para o editor montar a área certa.</p>
    <div class="prod-lista">${produtos.map((p) => `
      <button type="button" class="prod-cartao" data-editar-produto="${e(p.id)}">
        <span class="prod-topo"><b>${e(p.nome)}</b><small>${e(nomeCategoria(p.categoria))}</small></span>
        <span class="prod-resumo">${p.noEditor === false ? '<span class="prod-selo desligado">Fora do editor</span>' : '<span class="prod-selo">No editor</span>'}
          ${p.tamanhos.length} ${p.tamanhos.length === 1 ? 'tamanho' : 'tamanhos'} · ${p.acabamentos.length} ${p.acabamentos.length === 1 ? 'material' : 'materiais'}
          ${p.tamanhoLivre ? ` · personalizado ${fatorTexto(p.tamanhoLivre.minimo)}–${fatorTexto(p.tamanhoLivre.maximo)} cm` : ''}</span>
      </button>`).join('')}</div>`
}

/** Conteúdo da janela de edição de um produto. */
export function htmlEditorProduto(p) {
  return `
    <div class="dialogo-topo">
      <div><h2 id="tituloDialogoAdmin">${e(p.nome)}</h2><p>Opções no Crie sua arte e na loja.</p></div>
      <button type="button" class="btn-fechar" data-fechar aria-label="Fechar">${icone('x')}</button>
    </div>
    <form class="dialogo-corpo orc-editor" id="formProdutoEditor" novalidate>
      <div class="estado-erro oculto" data-erro role="alert"></div>
      <label class="admin-opcao"><span><b>Aparece no Crie sua arte</b><small>Desligado, o produto continua na loja, mas some do editor.</small></span>
        <input type="checkbox" role="switch" class="interruptor" name="noEditor"${p.noEditor === false ? '' : ' checked'}></label>
      <fieldset class="orc-grupo"><legend>Tamanhos prontos <small>(× = multiplicador do preço)</small></legend>
        <div data-lista="tamanho">${p.tamanhos.map((t) => linhaOpcao('tamanho', t)).join('')}</div>
        <p class="texto-pequeno texto-suave" data-aviso-medida></p>
        <button type="button" class="btn btn-claro" data-adicionar="tamanho">${icone('plus', 'icone icone-p')}Tamanho</button>
      </fieldset>
      <fieldset class="orc-grupo"><legend>Tamanho personalizado</legend>
        <label class="admin-opcao"><span><b>Cliente digita a medida</b><small>Preço a combinar: a equipe confirma o valor.</small></span>
          <input type="checkbox" role="switch" class="interruptor" name="livreAtivo"${p.tamanhoLivre ? ' checked' : ''}></label>
        <div class="linha-2" data-livre>
          <label class="campo">Mínimo (cm)<input name="livreMinimo" inputmode="decimal" value="${e(fatorTexto(p.tamanhoLivre?.minimo ?? 2))}"></label>
          <label class="campo">Máximo (cm)<input name="livreMaximo" inputmode="decimal" value="${e(fatorTexto(p.tamanhoLivre?.maximo ?? 100))}"></label>
        </div>
      </fieldset>
      <fieldset class="orc-grupo"><legend>Materiais <small>(× = multiplicador do preço)</small></legend>
        <div data-lista="acabamento">${p.acabamentos.map((a) => linhaOpcao('acabamento', a)).join('')}</div>
        <button type="button" class="btn btn-claro" data-adicionar="acabamento">${icone('plus', 'icone icone-p')}Material</button>
      </fieldset>
      <button class="btn btn-largo" type="submit">${icone('check', 'icone icone-p')}Salvar produto</button>
    </form>`
}

/** Liga o formulário: adicionar/remover linhas, aviso de medida e envio. */
export function ligarEditorProduto(form, produto, aoSalvar) {
  const opcoes = (tipo) => [...form.querySelectorAll(`[data-opcao="${tipo}"]`)].map((l) => ({
    nome: l.querySelector('[data-campo="nome"]').value, fator: l.querySelector('[data-campo="fator"]').value,
  }))
  const avisarMedidas = () => {
    const semMedida = opcoes('tamanho').filter((t) => t.nome.trim() && !medidasDoTamanho(t.nome))
    form.querySelector('[data-aviso-medida]').textContent = semMedida.length
      ? `Sem medida reconhecida (o editor não usa): ${semMedida.map((t) => t.nome.trim()).join(', ')}.` : ''
  }
  const livre = () => form.querySelector('[data-livre]').classList.toggle('oculto', !form.livreAtivo.checked)
  livre()
  avisarMedidas()
  form.addEventListener('input', avisarMedidas)
  form.livreAtivo.addEventListener('change', livre)
  form.addEventListener('click', (ev) => {
    const adicionar = ev.target.closest('[data-adicionar]')?.dataset.adicionar
    if (adicionar) {
      const lista = form.querySelector(`[data-lista="${adicionar}"]`)
      lista.insertAdjacentHTML('beforeend', linhaOpcao(adicionar))
      lista.lastElementChild.querySelector('input').focus()
    }
    if (ev.target.closest('[data-remover]')) { ev.target.closest('[data-opcao]').remove(); avisarMedidas() }
  })
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault()
    const erro = form.querySelector('[data-erro]')
    const { dados, erro: mensagem } = validarProdutoEditor({
      id: produto.id, noEditor: form.noEditor.checked, tamanhos: opcoes('tamanho'), acabamentos: opcoes('acabamento'),
      livreAtivo: form.livreAtivo.checked, livreMinimo: form.livreMinimo.value, livreMaximo: form.livreMaximo.value,
    })
    erro.textContent = mensagem ?? ''
    erro.classList.toggle('oculto', !mensagem)
    if (!dados) return
    const botao = form.querySelector('[type="submit"]')
    botao.disabled = true
    try {
      await aoSalvar(dados)
    } catch (falha) {
      erro.textContent = falha.message || 'Não foi possível salvar.'
      erro.classList.remove('oculto')
    } finally {
      botao.disabled = false
    }
  })
}
