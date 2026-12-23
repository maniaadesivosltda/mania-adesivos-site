// Orçamento personalizado: serviço, medidas conforme o serviço, referência com prévia.
// Registra no banco (quando existe), envia o arquivo e prepara o WhatsApp.
import { porId, escaparHtml } from '../utils/html.js'
import { loja } from '../config/loja.js'
import { arquivoReferencia, SERVICO_OUTRO, MEDIDAS_MAX } from '../config/orcamento.js'
import { linkWhatsApp, mensagemOrcamento } from '../servicos/whatsapp.js'
import { validarArquivoArte } from '../servicos/arquivos.js'
import { registrarOrcamento, enviarArquivo } from '../servicos/pedidos.js'
import { textoDasMedidas, textoTamanho } from '../servicos/orcamento.js'
import { mensagemDeErro } from '../utils/erros.js'
import { abrirDialogo } from './dialogos.js'
import { fraseForaDoHorario } from './aviso-horario.js'
import { icone } from './icones.js'

const tamanhoLegivel = (bytes) => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`)

/** Serviços sob medida ativos, no formato do formulário. */
export const servicosDoOrcamento = (areas) => areas.filter((a) => a.grupo === 'sob-medida' && a.ativo !== false)
  .map((a) => ({ id: a.id, titulo: a.nome, icone: a.icone, orcamento: a.orcamento ?? {} }))

/** areas: serviços da equipe (src/dados/equipe.js ou banco); a lista é trocada quando o banco responde. */
export function criarDialogoOrcamento({ areas }) {
  const form = porId('formOrcamento')
  const botao = porId('botaoPrepararOrcamento')
  const caixa = porId('envioReferencia')
  const previa = porId('previaReferencia')
  let urlPrevia = null

  // ---------- Tipo de serviço ----------
  let lista = []
  const servicoAtual = () => form.servicoId?.value ?? ''
  const config = () => lista.find((s) => s.id === servicoAtual())?.orcamento ?? null
  const nomeServico = () => (servicoAtual() === SERVICO_OUTRO
    ? `Outro: ${form.outroServico.value.trim()}`
    : lista.find((s) => s.id === servicoAtual())?.titulo ?? '')

  function desenharServicos() {
    porId('opcoesServico').innerHTML = [...lista, { id: SERVICO_OUTRO, titulo: 'Outro', icone: 'outro' }].map((s) => `
      <label class="cartao-opcao"><input type="radio" name="servicoId" value="${escaparHtml(s.id)}" required>
        <span>${icone(`o-${s.icone || 'outro'}`)}<b>${escaparHtml(s.titulo)}</b></span></label>`).join('')
  }

  // ---------- O que o serviço pede (configurado no painel) ----------
  const cartao = (tipo, nome, valor, ic, extra = '') => `
    <label class="cartao-opcao cartao-opcao-p"><input type="${tipo}" name="${nome}" value="${escaparHtml(valor)}" ${extra}>
      <span>${icone(`o-${ic || 'outro'}`)}<b>${escaparHtml(valor)}</b></span></label>`

  function desenharMedidas() {
    const c = config()
    if (!c) { porId('camposMedidas').innerHTML = servicoAtual() === SERVICO_OUTRO ? campoLivre() : ''; return }
    let html = ''
    if (c.categorias?.opcoes?.length) {
      html += `<fieldset class="campo-servicos"><legend>${escaparHtml(c.categorias.rotulo)}</legend>
        <div class="opcoes-cartoes">${c.categorias.opcoes.map((o) => cartao('radio', 'categoria', o.nome, o.icone)).join('')}</div></fieldset>`
    }
    if (c.extra) html += `<label class="campo">${escaparHtml(c.extra.rotulo)}<input name="medidaExtra" maxlength="80" placeholder="${escaparHtml(c.extra.exemplo ?? '')}"></label>`
    if (c.partes?.length) {
      html += `<fieldset class="campo-servicos"><legend>Onde vai aplicar <small class="texto-suave">(marque uma ou mais)</small></legend>
        <div class="opcoes-cartoes">${c.partes.map((p, i) => cartao('checkbox', 'parte', p.nome, p.icone, `data-parte="${i}"`)).join('')}</div>
        <div class="medidas-partes" id="medidasPartes"></div>
        <label class="medida-nao-sei"><input type="checkbox" name="medirNaLoja"><span>Não sei as medidas: a equipe mede ou combina comigo</span></label>
      </fieldset>`
    } else if (c.medidaLivre) {
      html += campoLivre()
    }
    if (c.quantidade) {
      const q = c.quantidade
      html += `<fieldset class="campo-servicos"><legend>${escaparHtml(q.rotulo)}</legend>
        <div class="servicos-opcoes">${q.opcoes.map((n) => `<label class="servico-opcao"><input type="radio" name="quantidade" value="${n}"><span>${n.toLocaleString('pt-BR')}</span></label>`).join('')}
          <label class="servico-opcao"><input type="radio" name="quantidade" value="outra"><span>Outra</span></label></div>
        <label class="campo oculto" id="campoQuantidade">Quantidade <small class="texto-suave">(de ${q.minimo.toLocaleString('pt-BR')} a ${q.maximo.toLocaleString('pt-BR')})</small>
          <input name="quantidadeOutra" type="number" inputmode="numeric" min="${q.minimo}" max="${q.maximo}" step="1"></label></fieldset>`
    }
    porId('camposMedidas').innerHTML = html
  }
  const campoLivre = () => '<label class="campo">Medidas <small class="texto-suave">(opcional)</small><input name="medidaLivre" maxlength="120" placeholder="Ex.: 100 × 50 cm"></label>'

  /** Linha de tamanhos de cada parte marcada: tamanhos prontos, outra medida ou a medir. */
  function desenharTamanhos() {
    const c = config()
    const caixa = porId('medidasPartes')
    if (!caixa || !c?.partes) return
    const marcadas = [...form.querySelectorAll('[data-parte]:checked')].map((el) => Number(el.dataset.parte))
    const anterior = Object.fromEntries([...caixa.querySelectorAll('[data-tamanhos]')].map((el) => [el.dataset.tamanhos, el]))
    caixa.innerHTML = ''
    for (const i of marcadas) {
      if (anterior[i]) { caixa.append(anterior[i]); continue }
      const p = c.partes[i]
      const bloco = document.createElement('div')
      bloco.className = 'medida-parte'
      bloco.dataset.tamanhos = i
      bloco.innerHTML = `
        <b>${icone(`o-${p.icone || 'outro'}`, 'icone icone-p')}${escaparHtml(p.nome)}</b>
        <div class="servicos-opcoes">
          ${p.tamanhos.map((tm, j) => `<label class="servico-opcao"><input type="radio" name="tamanho${i}" value="${j}"${j === 0 ? ' checked' : ''}><span>${escaparHtml(textoTamanho(tm))}</span></label>`).join('')}
          <label class="servico-opcao"><input type="radio" name="tamanho${i}" value="outra"${p.tamanhos.length ? '' : ' checked'}><span>Outra medida</span></label>
          <label class="servico-opcao"><input type="radio" name="tamanho${i}" value="medir"><span>A medir</span></label>
        </div>
        <span class="medida-tamanho"${p.tamanhos.length ? ' hidden' : ''}>
          <input name="largura${i}" inputmode="decimal" maxlength="7" placeholder="Largura" aria-label="Largura de ${escaparHtml(p.nome)} em cm">
          <span aria-hidden="true">×</span>
          <input name="altura${i}" inputmode="decimal" maxlength="7" placeholder="Altura" aria-label="Altura de ${escaparHtml(p.nome)} em cm">
          <small>cm</small>
        </span>`
      caixa.append(bloco)
    }
  }

  function lerMedidas() {
    const c = config() ?? {}
    const valor = (nome) => form.elements[nome]?.value ?? ''
    const partes = [...form.querySelectorAll('[data-parte]:checked')].map((el) => {
      const i = Number(el.dataset.parte)
      const parte = c.partes[i]
      const escolha = valor(`tamanho${i}`)
      if (escolha === 'medir') return { nome: parte.nome }
      if (escolha === 'outra' || escolha === '') return { nome: parte.nome, largura: valor(`largura${i}`), altura: valor(`altura${i}`) }
      return { nome: parte.nome, tamanho: parte.tamanhos[Number(escolha)] }
    })
    const q = valor('quantidade')
    return textoDasMedidas({
      categoria: c.categorias ? { rotulo: c.categorias.rotulo, valor: valor('categoria') } : null,
      extra: c.extra ? { rotulo: c.extra.rotulo, valor: valor('medidaExtra') } : null,
      partes,
      medirNaLoja: Boolean(form.elements.medirNaLoja?.checked),
      quantidade: c.quantidade && q ? { rotulo: c.quantidade.rotulo, valor: q === 'outra' ? valor('quantidadeOutra') : q } : null,
      livre: valor('medidaLivre'),
    }).slice(0, MEDIDAS_MAX)
  }

  form.addEventListener('change', (e) => {
    const alvo = e.target
    if (alvo.name === 'servicoId') {
      const outro = servicoAtual() === SERVICO_OUTRO
      porId('campoOutroServico').classList.toggle('oculto', !outro)
      form.outroServico.required = outro
      desenharMedidas()
      if (outro) form.outroServico.focus()
    } else if (alvo.dataset.parte !== undefined) {
      desenharTamanhos()
    } else if (/^tamanho\d+$/.test(alvo.name)) {
      const campos = alvo.closest('.medida-parte').querySelector('.medida-tamanho')
      campos.hidden = alvo.value !== 'outra'
      if (!campos.hidden) campos.querySelector('input').focus()
    } else if (alvo.name === 'quantidade') {
      const outra = alvo.value === 'outra'
      porId('campoQuantidade').classList.toggle('oculto', !outra)
      form.quantidadeOutra.required = outra
      if (outra) form.quantidadeOutra.focus()
    }
  })

  // ---------- Referência com prévia ----------
  form.referencia.accept = arquivoReferencia.extensoes
  porId('dicaArquivoOrcamento').textContent = `PNG, JPG ou PDF · até ${arquivoReferencia.tamanhoMaximoMB} MB`

  // Arte feita no editor ("Outro" produto): o PDF já foi enviado (ou baixado) lá; aqui só aparece anexado.
  let anexoPronto = null

  function limparReferencia() {
    anexoPronto = null
    form.referencia.value = ''
    if (urlPrevia) URL.revokeObjectURL(urlPrevia)
    urlPrevia = null
    previa.innerHTML = ''
    previa.classList.add('oculto')
    caixa.classList.remove('com-arquivo')
    porId('tirarReferencia').classList.add('oculto')
  }
  form.referencia.addEventListener('change', () => {
    const arquivo = form.referencia.files[0]
    const erro = arquivo && (validarArquivoArte(arquivo, arquivoReferencia)
      ?? (arquivoReferencia.tipos.includes(arquivo.type) ? null : 'Envie PNG, JPG ou PDF.'))
    if (!arquivo || erro) {
      limparReferencia()
      porId('erroArquivoOrcamento').textContent = erro || ''
      return
    }
    porId('erroArquivoOrcamento').textContent = ''
    if (urlPrevia) URL.revokeObjectURL(urlPrevia)
    urlPrevia = URL.createObjectURL(arquivo)
    const imagem = arquivo.type.startsWith('image/')
    previa.innerHTML = `
      ${imagem ? `<img src="${urlPrevia}" alt="Prévia da referência">` : `<span class="previa-pdf">${icone('file-text')}<b>PDF</b></span>`}
      <span class="previa-info"><b>${escaparHtml(arquivo.name)}</b><small>${tamanhoLegivel(arquivo.size)}${imagem ? '' : ` · <a href="${urlPrevia}" target="_blank" rel="noopener">abrir prévia</a>`}</small></span>`
    previa.classList.remove('oculto')
    caixa.classList.add('com-arquivo')
    porId('tirarReferencia').classList.remove('oculto')
  })
  porId('tirarReferencia').addEventListener('click', limparReferencia)

  function mostrarAnexoPronto(anexo) {
    anexoPronto = anexo
    previa.innerHTML = `
      ${anexo.previa ? `<img src="${anexo.previa}" alt="Prévia da arte">` : `<span class="previa-pdf">${icone('file-text')}<b>PDF</b></span>`}
      <span class="previa-info"><b>${escaparHtml(anexo.nome)}</b><small>Arte criada no editor${anexo.caminho ? ' · já enviada' : ' · anexe no WhatsApp'}</small></span>`
    previa.classList.remove('oculto')
    caixa.classList.add('com-arquivo')
    porId('tirarReferencia').classList.remove('oculto')
  }

  // ---------- Envio ----------
  const mostrarPrevia = (sim) => {
    form.classList.toggle('oculto', sim)
    porId('previaOrcamento').classList.toggle('oculto', !sim)
  }

  // "Já tenho a arte": o arquivo passa a ser obrigatório.
  function atualizarArtePronta() {
    const exigir = form.jaTenhoArte.checked
    porId('rotuloReferencia').innerHTML = exigir ? 'Arquivo da arte <small class="texto-suave">(obrigatório)</small>' : 'Referência <small class="texto-suave">(opcional)</small>'
  }
  form.jaTenhoArte.addEventListener('change', atualizarArtePronta)

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    porId('erroOrcamento').textContent = ''
    if (form.jaTenhoArte.checked && !anexoPronto && !form.referencia.files[0]) {
      porId('erroArquivoOrcamento').textContent = 'Envie o arquivo da arte (PNG, JPG ou PDF).'
      caixa.focus?.()
      porId('envioReferencia').scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }
    if (!form.reportValidity()) return
    botao.disabled = true
    const detalhes = form.jaTenhoArte.checked ? `Já tenho a arte pronta. ${form.detalhes.value}`.slice(0, 800) : form.detalhes.value
    const dados = { nome: form.nome.value, servico: nomeServico(), medidas: lerMedidas(), detalhes }
    const arquivo = form.referencia.files[0] ?? null
    const anexo = anexoPronto
    let numero = null
    let arquivoRecebido = false
    try {
      const caminho = anexo ? anexo.caminho || null : await enviarArquivo(arquivo)
      arquivoRecebido = Boolean(caminho)
      const registro = await registrarOrcamento({ ...dados, arquivo: caminho })
      numero = registro?.numero ?? null
    } catch (erro) {
      porId('erroOrcamento').textContent = mensagemDeErro(erro, 'Não foi possível registrar o orçamento. Tente de novo ou fale pelo WhatsApp.')
      botao.disabled = false
      return
    }
    botao.disabled = false
    const texto = mensagemOrcamento({ ...dados, arquivo: anexo?.nome ?? arquivo?.name, numero, arquivoRecebido })
    porId('mensagemOrcamento').textContent = texto
    porId('numeroOrcamento').classList.toggle('oculto', !numero)
    porId('numeroOrcamento').textContent = numero ? `Orçamento nº ${numero} registrado` : ''
    porId('enviarOrcamento').href = linkWhatsApp(loja.whatsapp, texto)
    porId('foraHorarioOrcamento').textContent = fraseForaDoHorario()
    mostrarPrevia(true)
  })
  porId('editarOrcamento').addEventListener('click', () => mostrarPrevia(false))

  function definirServicos(novas) {
    lista = servicosDoOrcamento(novas)
    desenharServicos()
  }
  definirServicos(areas)

  return {
    definirServicos,
    /**
     * servico: nome do serviço (como aparece no site) para já vir marcado.
     * arte: { produto, medidas, anexo: { nome, caminho, previa } } quando vem do editor com "Outro" produto.
     */
    abrir(servico = '', arte = null) {
      form.reset()
      limparReferencia()
      porId('erroOrcamento').textContent = ''
      porId('erroArquivoOrcamento').textContent = ''
      const escolhido = lista.find((s) => s.titulo === servico)
      if (escolhido) form.querySelector(`[name="servicoId"][value="${CSS.escape(escolhido.id)}"]`).checked = true
      porId('campoOutroServico').classList.add('oculto')
      form.outroServico.required = false
      if (arte) {
        form.querySelector(`[name="servicoId"][value="${SERVICO_OUTRO}"]`).checked = true
        porId('campoOutroServico').classList.remove('oculto')
        form.outroServico.required = true
        form.outroServico.value = `Arte do editor: ${arte.produto}`.slice(0, 60)
      }
      desenharMedidas()
      if (arte) {
        if (form.medidaLivre) form.medidaLivre.value = arte.medidas
        form.detalhes.value = arte.quantidade > 1 ? `Quantidade: ${arte.quantidade}` : ''
        mostrarAnexoPronto(arte.anexo)
        form.jaTenhoArte.checked = true
      }
      atualizarArtePronta()
      mostrarPrevia(false)
      abrirDialogo('dialogoOrcamento')
    },
  }
}
