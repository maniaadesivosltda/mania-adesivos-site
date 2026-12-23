// Orçamento personalizado: monta a mensagem, mostra a prévia e abre o WhatsApp.
import { porId, escaparHtml } from '../utils/html.js'
import { loja, arquivoArte } from '../config/loja.js'
import { linkWhatsApp, mensagemOrcamento } from '../servicos/whatsapp.js'
import { validarArquivoArte } from '../servicos/arquivos.js'
import { abrirDialogo } from './dialogos.js'

const SERVICO_PADRAO = 'Projeto personalizado'

export function criarDialogoOrcamento({ servicos }) {
  const form = porId('formOrcamento')
  let mensagem = ''

  form.servico.innerHTML = [SERVICO_PADRAO, ...servicos.map((s) => s.titulo)]
    .map((s) => `<option>${escaparHtml(s)}</option>`).join('')
  form.referencia.accept = arquivoArte.extensoes

  form.referencia.addEventListener('change', () => {
    const erro = validarArquivoArte(form.referencia.files[0], arquivoArte)
    porId('erroArquivoOrcamento').textContent = erro ?? ''
    if (erro) form.referencia.value = ''
  })

  const mostrarPrevia = (sim) => {
    form.classList.toggle('oculto', sim)
    porId('previaOrcamento').classList.toggle('oculto', !sim)
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const dados = Object.fromEntries(new FormData(form))
    mensagem = mensagemOrcamento({ ...dados, arquivo: form.referencia.files[0]?.name })
    porId('mensagemOrcamento').textContent = mensagem
    mostrarPrevia(true)
  })
  porId('editarOrcamento').addEventListener('click', () => mostrarPrevia(false))
  porId('enviarOrcamento').addEventListener('click', () => window.open(linkWhatsApp(loja.whatsapp, mensagem), '_blank', 'noopener'))

  return {
    abrir(servico = '') {
      form.reset()
      porId('erroArquivoOrcamento').textContent = ''
      const existe = Array.from(form.servico.options).some((o) => o.value === servico)
      form.servico.value = existe ? servico : SERVICO_PADRAO
      mostrarPrevia(false)
      abrirDialogo('dialogoOrcamento')
    },
  }
}
