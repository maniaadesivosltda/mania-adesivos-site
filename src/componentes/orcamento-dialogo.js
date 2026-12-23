// Orçamento personalizado: serviço, medidas conforme o serviço, referência com prévia.
// Registra no banco (quando existe), envia o arquivo e prepara o WhatsApp.
import { porId, escaparHtml } from '../utils/html.js'
import { loja } from '../config/loja.js'
import { medidasPorServico, arquivoReferencia, SERVICO_OUTRO, MEDIDAS_MAX } from '../config/orcamento.js'
import { linkWhatsApp, mensagemOrcamento } from '../servicos/whatsapp.js'
import { validarArquivoArte } from '../servicos/arquivos.js'
import { registrarOrcamento, enviarArquivo } from '../servicos/pedidos.js'
import { textoDasMedidas } from '../servicos/orcamento.js'
import { mensagemDeErro } from '../utils/erros.js'
import { abrirDialogo } from './dialogos.js'
import { fraseForaDoHorario } from './aviso-horario.js'
import { icone } from './icones.js'

const tamanhoLegivel = (bytes) => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`)

/** servicos: [{ id, titulo }] — os serviços sob medida, na ordem do formulário. */
export function criarDialogoOrcamento({ servicos }) {
  const form = porId('formOrcamento')
  const botao = porId('botaoPrepararOrcamento')
  const caixa = porId('envioReferencia')
  const previa = porId('previaReferencia')
  let urlPrevia = null

  // ---------- Tipo de serviço ----------
  porId('opcoesServico').innerHTML = [...servicos, { id: SERVICO_OUTRO, titulo: 'Outro' }].map((s) => `
    <label class="servico-opcao"><input type="radio" name="servicoId" value="${escaparHtml(s.id)}" required><span>${escaparHtml(s.titulo)}</span></label>`).join('')
  const servicoAtual = () => form.servicoId.value
  const nomeServico = () => (servicoAtual() === SERVICO_OUTRO
    ? `Outro: ${form.outroServico.value.trim()}`
    : servicos.find((s) => s.id === servicoAtual())?.titulo ?? '')

  // ---------- Medidas conforme o serviço ----------
  function desenharMedidas() {
    const regra = medidasPorServico[servicoAtual()]
    const extra = regra?.extra ? `<label class="campo">${escaparHtml(regra.extra.rotulo)}<input name="medidaExtra" maxlength="80" placeholder="${escaparHtml(regra.extra.exemplo)}"></label>` : ''
    let corpo
    if (regra?.partes) {
      corpo = `
        <fieldset class="campo-medidas">
          <legend>Onde vai aplicar <small class="texto-suave">(marque e informe as medidas, se souber)</small></legend>
          ${regra.partes.map((parte, i) => `
          <div class="medida-parte">
            <label class="medida-marcar"><input type="checkbox" value="${escaparHtml(parte)}" data-parte="${i}"><span>${escaparHtml(parte)}</span></label>
            <span class="medida-tamanho" hidden>
              <input name="largura${i}" inputmode="decimal" maxlength="6" placeholder="Largura" aria-label="Largura de ${escaparHtml(parte)} em cm">
              <span aria-hidden="true">×</span>
              <input name="altura${i}" inputmode="decimal" maxlength="6" placeholder="Altura" aria-label="Altura de ${escaparHtml(parte)} em cm">
              <small>cm</small>
            </span>
          </div>`).join('')}
          <label class="medida-nao-sei"><input type="checkbox" name="medirNaLoja"><span>Não sei as medidas: a equipe mede ou combina comigo</span></label>
        </fieldset>`
    } else if (regra?.quantidade) {
      corpo = `
        <label class="campo">Quantidade<select name="quantidade">
          <option value="">Escolha</option>${regra.quantidade.map((q) => `<option>${escaparHtml(q)}</option>`).join('')}<option value="outra">Outra quantidade</option>
        </select></label>`
    } else {
      corpo = `<label class="campo">Medidas <small class="texto-suave">(opcional)</small><input name="medidaLivre" maxlength="120" placeholder="Ex.: 100 × 50 cm"></label>`
    }
    porId('camposMedidas').innerHTML = extra + corpo
  }

  function lerMedidas() {
    const regra = medidasPorServico[servicoAtual()]
    const valor = (nome) => form.elements[nome]?.value ?? ''
    return textoDasMedidas({
      extra: regra?.extra ? { rotulo: regra.extra.rotulo, valor: valor('medidaExtra') } : null,
      partes: regra?.partes?.map((nome, i) => ({
        nome, marcada: Boolean(form.querySelector(`[data-parte="${i}"]`)?.checked), largura: valor(`largura${i}`), altura: valor(`altura${i}`),
      })) ?? [],
      medirNaLoja: Boolean(form.elements.medirNaLoja?.checked),
      quantidade: valor('quantidade'),
      livre: valor('medidaLivre'),
    }).slice(0, MEDIDAS_MAX)
  }

  form.addEventListener('change', (e) => {
    if (e.target.name === 'servicoId') {
      const outro = servicoAtual() === SERVICO_OUTRO
      porId('campoOutroServico').classList.toggle('oculto', !outro)
      form.outroServico.required = outro
      desenharMedidas()
      if (outro) form.outroServico.focus()
    }
    if (e.target.dataset.parte !== undefined) {
      const tamanho = e.target.closest('.medida-parte').querySelector('.medida-tamanho')
      tamanho.hidden = !e.target.checked
      if (e.target.checked) tamanho.querySelector('input').focus()
    }
  })

  // ---------- Referência com prévia ----------
  form.referencia.accept = arquivoReferencia.extensoes
  porId('dicaArquivoOrcamento').textContent = `PNG, JPG ou PDF · até ${arquivoReferencia.tamanhoMaximoMB} MB`

  function limparReferencia() {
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

  // ---------- Envio ----------
  const mostrarPrevia = (sim) => {
    form.classList.toggle('oculto', sim)
    porId('previaOrcamento').classList.toggle('oculto', !sim)
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    porId('erroOrcamento').textContent = ''
    if (!form.reportValidity()) return
    botao.disabled = true
    const dados = { nome: form.nome.value, servico: nomeServico(), medidas: lerMedidas(), detalhes: form.detalhes.value }
    const arquivo = form.referencia.files[0] ?? null
    let numero = null
    let arquivoRecebido = false
    try {
      const caminho = await enviarArquivo(arquivo)
      arquivoRecebido = Boolean(caminho)
      const registro = await registrarOrcamento({ ...dados, arquivo: caminho })
      numero = registro?.numero ?? null
    } catch (erro) {
      porId('erroOrcamento').textContent = mensagemDeErro(erro, 'Não foi possível registrar o orçamento. Tente de novo ou fale pelo WhatsApp.')
      botao.disabled = false
      return
    }
    botao.disabled = false
    const texto = mensagemOrcamento({ ...dados, arquivo: arquivo?.name, numero, arquivoRecebido })
    porId('mensagemOrcamento').textContent = texto
    porId('numeroOrcamento').classList.toggle('oculto', !numero)
    porId('numeroOrcamento').textContent = numero ? `Orçamento nº ${numero} registrado` : ''
    porId('enviarOrcamento').href = linkWhatsApp(loja.whatsapp, texto)
    porId('foraHorarioOrcamento').textContent = fraseForaDoHorario()
    mostrarPrevia(true)
  })
  porId('editarOrcamento').addEventListener('click', () => mostrarPrevia(false))

  return {
    /** servico: nome do serviço (como aparece no site) para já vir marcado. */
    abrir(servico = '') {
      form.reset()
      limparReferencia()
      porId('erroOrcamento').textContent = ''
      porId('erroArquivoOrcamento').textContent = ''
      const escolhido = servicos.find((s) => s.titulo === servico)
      if (escolhido) form.querySelector(`[name="servicoId"][value="${CSS.escape(escolhido.id)}"]`).checked = true
      porId('campoOutroServico').classList.add('oculto')
      form.outroServico.required = false
      desenharMedidas()
      mostrarPrevia(false)
      abrirDialogo('dialogoOrcamento')
    },
  }
}
