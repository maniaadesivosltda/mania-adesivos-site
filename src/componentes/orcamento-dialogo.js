// Orçamento personalizado: registra no banco (quando existe), envia o arquivo e prepara o WhatsApp.
import { porId, escaparHtml } from '../utils/html.js'
import { loja, arquivoArte } from '../config/loja.js'
import { linkWhatsApp, mensagemOrcamento } from '../servicos/whatsapp.js'
import { validarArquivoArte } from '../servicos/arquivos.js'
import { registrarOrcamento, enviarArquivo } from '../servicos/pedidos.js'
import { mensagemDeErro } from '../utils/erros.js'
import { abrirDialogo } from './dialogos.js'
import { fraseForaDoHorario } from './aviso-horario.js'

const SERVICO_PADRAO = 'Projeto personalizado'

export function criarDialogoOrcamento({ servicos }) {
  const form = porId('formOrcamento')
  const botao = porId('botaoPrepararOrcamento')

  form.servico.innerHTML = [...new Set([SERVICO_PADRAO, ...servicos.map((s) => s.titulo)])]
    .map((s) => `<option>${escaparHtml(s)}</option>`).join('')
  form.referencia.accept = arquivoArte.extensoes
  porId('dicaArquivoOrcamento').textContent = `Foto, PDF ou desenho de referência. Até ${arquivoArte.tamanhoMaximoMB} MB.`

  form.referencia.addEventListener('change', () => {
    const erro = validarArquivoArte(form.referencia.files[0], arquivoArte)
    porId('erroArquivoOrcamento').textContent = erro ?? ''
    if (erro) form.referencia.value = ''
  })

  const mostrarPrevia = (sim) => {
    form.classList.toggle('oculto', sim)
    porId('previaOrcamento').classList.toggle('oculto', !sim)
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    porId('erroOrcamento').textContent = ''
    botao.disabled = true
    const dados = Object.fromEntries(new FormData(form))
    const arquivo = form.referencia.files[0] ?? null
    let numero = null
    let arquivoRecebido = false
    try {
      const caminho = await enviarArquivo(arquivo)
      arquivoRecebido = Boolean(caminho)
      const registro = await registrarOrcamento({
        nome: dados.nome, servico: dados.servico, medidas: dados.medidas, detalhes: dados.detalhes, arquivo: caminho,
      })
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
    abrir(servico = '') {
      form.reset()
      porId('erroOrcamento').textContent = ''
      porId('erroArquivoOrcamento').textContent = ''
      const existe = Array.from(form.servico.options).some((o) => o.value === servico)
      form.servico.value = existe ? servico : SERVICO_PADRAO
      mostrarPrevia(false)
      abrirDialogo('dialogoOrcamento')
    },
  }
}
