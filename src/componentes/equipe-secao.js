// Seções "Nossa equipe" e "Depoimentos" da página inicial, e a janela para enviar um depoimento.
import { porId, escaparHtml } from '../utils/html.js'
import { urlPublica } from '../utils/caminhos.js'
import { servicosDe, enviarDepoimento } from '../servicos/equipe.js'
import { icone } from './icones.js'
import { abrirDialogo } from './dialogos.js'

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
      <figure class="depoimento">
        ${estrelas(d.nota)}
        <blockquote>${escaparHtml(d.texto)}</blockquote>
        <figcaption><span class="depoimento-inicial" aria-hidden="true">${escaparHtml(d.nome.trim()[0]?.toUpperCase() ?? '?')}</span>
          <span><b>${escaparHtml(d.nome)}</b>${nome(d.funcionario) ? `<small>Atendido por ${escaparHtml(nome(d.funcionario))}</small>` : ''}</span></figcaption>
      </figure>`).join('')
    : `<div class="depoimentos-vazio">${icone('message-square-quote')}<p><b>Seja o primeiro a contar como foi.</b>Fez um trabalho com a Mania? Seu depoimento ajuda outras pessoas a escolher.</p></div>`
}

/** Janela de envio. aoEnviar é chamado depois do envio (para atualizar a lista, se for o caso). */
export function criarDialogoDepoimento({ funcionarios }) {
  const form = porId('formDepoimento')
  const erro = porId('erroDepoimento')
  porId('funcionarioDepoimento').innerHTML = `<option value="">Não lembro / não sei</option>${funcionarios
    .map((f) => `<option value="${escaparHtml(f.id)}">${escaparHtml(f.nome)}</option>`).join('')}`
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
      await enviarDepoimento({
        nome: form.elements.nome.value.trim(), texto: texto.value.trim(),
        nota: form.elements.nota.value, funcionario: form.elements.funcionario.value,
      })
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
      form.classList.remove('oculto')
      porId('sucessoDepoimento').classList.add('oculto')
      porId('contadorDepoimento').textContent = '0 / 500'
      porId('erroNota').textContent = ''
      erro.classList.add('oculto')
      abrirDialogo('dialogoDepoimento')
    },
  }
}
