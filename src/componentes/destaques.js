// Banner rotativo do topo da página.
import { porId } from '../utils/html.js'
import { urlPublica } from '../utils/caminhos.js'

const INTERVALO_MS = 7000

/**
 * @param {Array} lista destaques do catálogo
 * @param {(destino: string) => void} aoClicar chamado com o "destino" do banner atual
 */
export function iniciarDestaques(lista, aoClicar) {
  if (!lista.length) return
  let atual = 0
  let temporizador
  const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  function mostrar(i) {
    atual = (i + lista.length) % lista.length
    const d = lista[atual]
    porId('destaqueChamada').textContent = d.chamada
    const titulo = porId('destaqueTitulo')
    titulo.textContent = d.titulo
    const destaque = document.createElement('span')
    destaque.textContent = d.tituloDestaque
    titulo.append(destaque)
    porId('destaqueTexto').textContent = d.texto
    porId('destaqueImagem').src = urlPublica(d.imagem)
    porId('destaqueBotao').querySelector('span').textContent = d.botao
    porId('destaquePontos').querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-current', String(j === atual)))
  }

  function agendar() {
    clearInterval(temporizador)
    if (!reduzirMovimento && lista.length > 1) temporizador = setInterval(() => mostrar(atual + 1), INTERVALO_MS)
  }

  porId('destaquePontos').innerHTML = lista
    .map((_, j) => `<button type="button" data-destaque="${j}" aria-label="Mostrar destaque ${j + 1}"></button>`)
    .join('')
  porId('destaquePontos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-destaque]')
    if (!b) return
    mostrar(Number(b.dataset.destaque))
    agendar()
  })
  porId('destaqueBotao').addEventListener('click', () => aoClicar(lista[atual].destino))

  mostrar(0)
  agendar()
}
