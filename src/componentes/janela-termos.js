// Janela com os Termos de uso e a Privacidade, aberta por cima do formulário (sem sair da página).
// O texto vem da própria página /privacidade/ (fonte única); se não carregar, o link abre em nova aba.
import { icone } from './icones.js'

let janela = null

function criarJanela() {
  janela = document.createElement('dialog')
  janela.className = 'janela-texto'
  janela.setAttribute('aria-labelledby', 'tituloJanelaTermos')
  janela.innerHTML = `
    <div class="dialogo-topo">
      <h2 id="tituloJanelaTermos">Termos de uso e privacidade</h2>
      <button type="button" class="btn-fechar" data-fechar aria-label="Fechar">${icone('x')}</button>
    </div>
    <div class="dialogo-corpo pagina-texto" tabindex="0"><p class="texto-suave">Carregando…</p></div>
    <div class="dialogo-rodape">
      <button type="button" class="btn btn-claro" data-fechar>Fechar</button>
      <button type="button" class="btn" data-aceitar>${icone('check')}Li e aceito</button>
    </div>`
  janela.addEventListener('click', (e) => {
    if (e.target === janela || e.target.closest('[data-fechar]')) janela.close()
  })
  document.body.append(janela)
}

async function carregarTexto(url) {
  const resposta = await fetch(url)
  if (!resposta.ok) throw new Error('sem texto')
  const pagina = new DOMParser().parseFromString(await resposta.text(), 'text/html')
  const texto = pagina.querySelector('.pagina-texto')
  if (!texto) throw new Error('sem texto')
  texto.querySelector('h1')?.remove() // o título já está no topo da janela
  texto.querySelector('.risco')?.remove()
  return texto.innerHTML
}

/** Liga os links `[data-termos]` de `raiz`: abrem a janela; "Li e aceito" marca a caixa `caixa`. */
export function ligarJanelaTermos(raiz, caixa) {
  raiz.querySelectorAll('[data-termos]').forEach((link) => {
    link.addEventListener('click', async (e) => {
      e.preventDefault()
      if (!janela) criarJanela()
      const corpo = janela.querySelector('.dialogo-corpo')
      janela.querySelector('[data-aceitar]').onclick = () => {
        if (caixa) {
          caixa.checked = true
          caixa.dispatchEvent(new Event('change', { bubbles: true }))
        }
        janela.close()
      }
      janela.showModal()
      try {
        corpo.innerHTML = await carregarTexto(link.href)
        corpo.scrollTop = 0
      } catch {
        janela.close()
        window.open(link.href, '_blank', 'noopener')
      }
    })
  })
}
