// Peças de formulário reutilizadas no login e na área do cliente:
// campo com ícone e mensagem de erro, olho da senha, máscaras, validação e botão "ocupado".
import { escaparHtml } from '../utils/html.js'
import { formatarCpf, formatarTelefone, forcaSenha } from '../servicos/validacao.js'
import { icone } from './icones.js'

let contador = 0

/** HTML de um campo. `mascara`: 'cpf' | 'telefone' | 'cpf-ou-email'. */
export function campo({ nome, rotulo, tipo = 'text', iconeNome, valor = '', dica = '', mascara = '', max = 120, auto = 'off', modo = '', extra = '', lateral = '' }) {
  const senha = tipo === 'password'
  const id = `campo-${nome}-${++contador}`
  return `
    <div class="campo campo-icone" data-campo="${nome}">
      <span class="campo-rotulo"><label for="${id}">${escaparHtml(rotulo)}</label>${lateral}</span>
      <span class="campo-caixa">
        ${iconeNome ? icone(iconeNome, 'icone icone-p campo-simbolo') : ''}
        <input id="${id}" name="${nome}" type="${tipo}" value="${escaparHtml(valor)}" maxlength="${max}" autocomplete="${auto}"
          ${modo ? `inputmode="${modo}"` : ''} ${mascara ? `data-mascara="${mascara}"` : ''} ${extra}>
        ${senha ? `<button type="button" class="ver-senha" aria-label="Mostrar senha">${icone('eye', 'icone icone-p')}</button>` : ''}
      </span>
      ${dica ? `<small>${escaparHtml(dica)}</small>` : ''}
      <span class="erro-campo" data-erro="${nome}" role="alert"></span>
    </div>`
}

export const barraForcaSenha = () => '<div class="forca-senha" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'

/** Liga máscaras, olho da senha e a barra de força em um formulário. */
export function prepararFormulario(form) {
  form.addEventListener('input', (e) => {
    const campoAlvo = e.target
    const mascara = campoAlvo.dataset?.mascara
    if (mascara === 'cpf') campoAlvo.value = formatarCpf(campoAlvo.value)
    if (mascara === 'telefone') campoAlvo.value = formatarTelefone(campoAlvo.value)
    if (mascara === 'cpf-ou-email' && /^[\d.-]+$/.test(campoAlvo.value)) campoAlvo.value = formatarCpf(campoAlvo.value)
    limparErro(form, campoAlvo.name)
    if (campoAlvo.type === 'password' || campoAlvo.dataset.senha) {
      const barra = form.querySelector('.forca-senha')
      if (barra) barra.dataset.nivel = forcaSenha(campoAlvo.value)
    }
  })
  form.addEventListener('click', (e) => {
    const botao = e.target.closest('.ver-senha')
    if (!botao) return
    const entrada = botao.parentElement.querySelector('input')
    const mostrar = entrada.type === 'password'
    entrada.type = mostrar ? 'text' : 'password'
    entrada.dataset.senha = '1'
    botao.setAttribute('aria-label', mostrar ? 'Esconder senha' : 'Mostrar senha')
    botao.innerHTML = icone(mostrar ? 'eye-off' : 'eye', 'icone icone-p')
  })
}

export function mostrarErro(form, nome, mensagem) {
  const alvo = form.querySelector(`[data-erro="${nome}"]`)
  if (alvo) alvo.textContent = mensagem
  form.querySelector(`[data-campo="${nome}"]`)?.classList.toggle('com-erro', Boolean(mensagem))
}

export const limparErro = (form, nome) => mostrarErro(form, nome, '')

export function erroGeral(form, mensagem) {
  const alvo = form.querySelector('.estado-erro')
  if (alvo) alvo.textContent = mensagem
}

/**
 * Valida com regras { nomeDoCampo: (elemento) => 'mensagem' | '' }.
 * Mostra os erros, foca o primeiro e devolve true se está tudo certo.
 */
export function validar(form, regras) {
  let primeiro = null
  for (const [nome, regra] of Object.entries(regras)) {
    const elemento = form.elements[nome]
    const mensagem = regra(elemento)
    mostrarErro(form, nome, mensagem)
    if (mensagem && !primeiro) primeiro = elemento
  }
  primeiro?.focus()
  return !primeiro
}

/** Desliga o botão e troca o texto enquanto a tarefa roda. */
export async function ocupado(botao, texto, tarefa) {
  const original = botao?.innerHTML
  if (botao) { botao.disabled = true; botao.textContent = texto }
  try {
    return await tarefa()
  } finally {
    if (botao) { botao.disabled = false; botao.innerHTML = original }
  }
}
