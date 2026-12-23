// Banner rotativo do topo da página: troca sozinho, com transição (estilos/animacoes.css),
// pausa com o mouse em cima e aceita deslizar o dedo no celular.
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
  const banner = document.querySelector('.destaque')
  banner.style.setProperty('--intervalo-destaque', `${INTERVALO_MS}ms`)

  function animarTroca() {
    banner.classList.remove('trocando')
    void banner.offsetWidth // reinicia a animação
    banner.classList.add('trocando')
  }

  function mostrar(i, animar = true) {
    atual = (i + lista.length) % lista.length
    if (animar && !reduzirMovimento) animarTroca()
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
    // Zera e marca de novo para a barrinha de progresso do ponto atual recomeçar.
    const pontos = porId('destaquePontos').querySelectorAll('button')
    pontos.forEach((b) => b.setAttribute('aria-current', 'false'))
    void banner.offsetWidth
    pontos[atual]?.setAttribute('aria-current', 'true')
  }

  function agendar() {
    clearInterval(temporizador)
    banner.classList.remove('pausado')
    if (!reduzirMovimento && lista.length > 1) temporizador = setInterval(() => mostrar(atual + 1), INTERVALO_MS)
  }
  function pausar() {
    clearInterval(temporizador)
    banner.classList.add('pausado')
  }

  // Mouse em cima pausa; ao sair, recomeça o tempo do banner atual.
  banner.addEventListener('mouseenter', pausar)
  banner.addEventListener('mouseleave', () => { mostrar(atual, false); agendar() })
  // Deslizar o dedo troca de banner.
  let inicioToque = null
  banner.addEventListener('touchstart', (e) => { inicioToque = e.touches[0].clientX }, { passive: true })
  banner.addEventListener('touchend', (e) => {
    if (inicioToque == null) return
    const distancia = e.changedTouches[0].clientX - inicioToque
    inicioToque = null
    if (Math.abs(distancia) < 50) return
    mostrar(atual + (distancia < 0 ? 1 : -1))
    agendar()
  })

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

  mostrar(0, false)
  agendar()
}
