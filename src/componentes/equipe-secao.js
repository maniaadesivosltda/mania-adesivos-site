// Seções "Nossa equipe" e "Depoimentos" da página inicial, e a janela para enviar um depoimento.
import { porId, escaparHtml } from '../utils/html.js'
import { urlPublica } from '../utils/caminhos.js'
import { servicosDe, enviarDepoimento } from '../servicos/equipe.js'
import { icone } from './icones.js'
import { abrirDialogo } from './dialogos.js'
import { reduzirFoto } from '../utils/imagem.js'

const FOTO_TIPOS = ['image/jpeg', 'image/png', 'image/webp']
const FOTO_MAX_MB = 8

const estrelas = (nota) => `<span class="estrelas" role="img" aria-label="Nota ${nota} de 5">${'★'.repeat(nota)}<span aria-hidden="true">${'★'.repeat(5 - nota)}</span></span>`

export function desenharEquipe({ funcionarios, areas }) {
  porId('gradeEquipe').innerHTML = funcionarios.map((f) => {
    const servicos = servicosDe(areas, f.id)
    return `
    <article class="pessoa">
      <div class="pessoa-foto">
        <img src="${urlPublica(f.foto)}" alt="Foto de ${escaparHtml(f.nome)}" loading="lazy" width="480" height="480">
        <span class="pessoa-cargo">${escaparHtml(f.cargo)}</span>
      </div>
      <div class="pessoa-info">
        <h3>${escaparHtml(f.nome)}</h3>
        <p>${escaparHtml(f.apresentacao)}</p>
        ${servicos.length ? `<ul class="pessoa-servicos" aria-label="Serviços com ${escaparHtml(f.nome)}">${servicos.slice(0, 5).map((s) => `<li>${escaparHtml(s)}</li>`).join('')}</ul>` : ''}
        <button type="button" class="btn btn-claro" data-orcamento="${escaparHtml(servicos[0] ?? '')}">Pedir orçamento com ${escaparHtml(f.nome)} ${icone('arrow-up-right', 'icone icone-p')}</button>
      </div>
    </article>`
  }).join('')
}

export function desenharDepoimentos(lista, funcionarios) {
  const nome = (id) => funcionarios.find((f) => f.id === id)?.nome
  porId('gradeDepoimentos').innerHTML = lista.length
    ? lista.map((d) => `
      <figure class="depoimento${d.fotoUrl ? ' com-foto' : ''}">
        ${d.fotoUrl ? `<img class="depoimento-foto" src="${escaparHtml(d.fotoUrl)}" alt="Trabalho de ${escaparHtml(d.nome)}" loading="lazy">` : ''}
        ${estrelas(d.nota)}
        <blockquote>${escaparHtml(d.texto)}</blockquote>
        <figcaption><span class="depoimento-inicial" aria-hidden="true">${escaparHtml(d.nome.trim()[0]?.toUpperCase() ?? '?')}</span>
          <span><b>${escaparHtml(d.nome)}</b>${nome(d.funcionario) ? `<small>Atendido por ${escaparHtml(nome(d.funcionario))}</small>` : ''}</span></figcaption>
      </figure>`).join('')
    : `<div class="depoimentos-vazio">${icone('message-square-quote')}<p><b>Seja o primeiro a contar como foi.</b>Fez um trabalho com a Mania? Seu depoimento ajuda outras pessoas a escolher.</p></div>`
}

/** Janela de envio. aoEnviar é chamado depois do envio (para atualizar a lista, se for o caso). */
export function criarDialogoDepoimento() {
  const form = porId('formDepoimento')
  const erro = porId('erroDepoimento')
  const caixaFoto = porId('envioFotoDepoimento')
  const previa = caixaFoto.querySelector('.envio-foto-previa')
  let foto = null // Blob já reduzido
  let preparandoFoto = Promise.resolve() // o envio espera a foto terminar de ser reduzida

  function limparFoto() {
    foto = null
    form.elements.foto.value = ''
    if (previa.src) URL.revokeObjectURL(previa.src)
    previa.removeAttribute('src')
    previa.classList.add('oculto')
    caixaFoto.classList.remove('com-foto')
    porId('tirarFotoDepoimento').classList.add('oculto')
  }
  form.elements.foto.addEventListener('change', async () => {
    const arquivo = form.elements.foto.files[0]
    porId('erroFotoDepoimento').textContent = ''
    if (!arquivo) return
    const problema = !FOTO_TIPOS.includes(arquivo.type) ? 'Use uma foto JPG, PNG ou WEBP.'
      : arquivo.size > FOTO_MAX_MB * 1024 * 1024 ? `A foto passa de ${FOTO_MAX_MB} MB.` : ''
    if (problema) { limparFoto(); porId('erroFotoDepoimento').textContent = problema; return }
    try {
      preparandoFoto = reduzirFoto(arquivo)
      foto = await preparandoFoto
      previa.src = URL.createObjectURL(foto)
      previa.classList.remove('oculto')
      caixaFoto.classList.add('com-foto')
      porId('tirarFotoDepoimento').classList.remove('oculto')
    } catch (falha) {
      limparFoto()
      porId('erroFotoDepoimento').textContent = falha.message
    }
  })
  porId('tirarFotoDepoimento').addEventListener('click', limparFoto)
  porId('notaEstrelas').innerHTML = [5, 4, 3, 2, 1].map((n) => `
    <input type="radio" name="nota" id="nota${n}" value="${n}"><label for="nota${n}" title="${n} de 5">★<span class="so-leitor">${n} de 5</span></label>`).join('')

  const texto = form.elements.texto
  texto.addEventListener('input', () => { porId('contadorDepoimento').textContent = `${texto.value.length} / 500` })

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    erro.classList.add('oculto')
    porId('erroNota').textContent = form.elements.nota.value ? '' : 'Escolha de 1 a 5 estrelas.'
    if (!form.elements.nota.value || !form.reportValidity()) return
    const botao = e.submitter ?? form.querySelector('[type=submit]')
    botao.disabled = true
    try {
      await preparandoFoto.catch(() => {})
      await enviarDepoimento({ nome: form.elements.nome.value.trim(), texto: texto.value.trim(), nota: form.elements.nota.value }, foto)
      form.classList.add('oculto')
      porId('sucessoDepoimento').classList.remove('oculto')
    } catch (falha) {
      erro.textContent = falha.message.endsWith('.') ? falha.message : `${falha.message}.`
      erro.classList.remove('oculto')
    } finally {
      botao.disabled = false
    }
  })

  return {
    abrir() {
      form.reset()
      limparFoto()
      porId('erroFotoDepoimento').textContent = ''
      form.classList.remove('oculto')
      porId('sucessoDepoimento').classList.add('oculto')
      porId('contadorDepoimento').textContent = '0 / 500'
      porId('erroNota').textContent = ''
      erro.classList.add('oculto')
      abrirDialogo('dialogoDepoimento')
    },
  }
}
