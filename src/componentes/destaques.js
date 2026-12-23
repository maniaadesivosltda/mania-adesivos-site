// Banner rotativo do topo da página: troca sozinho a cada loja.intervaloDestaquesMs, como um slide
// (texto sai para um lado e o próximo entra do outro, a foto troca com zoom). Pausa com o mouse em cima
// ou com o foco do teclado dentro dele, e aceita deslizar o dedo no celular.
// Com "reduzir movimento" no sistema, continua trocando, mas só com transparência.
import { animate } from 'motion/mini'
import { stagger } from 'motion'
import { porId } from '../utils/html.js'
import { urlPublica } from '../utils/caminhos.js'
import { loja } from '../config/loja.js'
import { reduzirMovimento } from './animacoes.js'

const SUAVE = [0.2, 0.8, 0.3, 1]

/** Carrega a próxima foto antes de trocar, para não aparecer em branco. */
function carregarFoto(src) {
  const img = new Image()
  img.src = src
  return img.decode().catch(() => {})
}

/**
 * @param {Array} lista destaques do catálogo
 * @param {(destino: string) => void} aoClicar chamado com o "destino" do banner atual
 */
export function iniciarDestaques(lista, aoClicar) {
  if (!lista.length) return
  const intervalo = loja.intervaloDestaquesMs
  const banner = document.querySelector('.destaque')
  const foto = porId('destaqueImagem')
  const partes = () => [...banner.querySelectorAll('.destaque-conteudo > *')]
  banner.style.setProperty('--intervalo-destaque', `${intervalo}ms`)
  let atual = 0
  let temporizador
  let trocando = Promise.resolve()

  function preencher(d) {
    porId('destaqueChamada').textContent = d.chamada
    const titulo = porId('destaqueTitulo')
    titulo.textContent = d.titulo
    const destaque = document.createElement('span')
    destaque.textContent = d.tituloDestaque
    titulo.append(destaque)
    porId('destaqueTexto').textContent = d.texto
    foto.src = urlPublica(d.imagem)
    porId('destaqueBotao').querySelector('span').textContent = d.botao
  }

  function marcarPonto() {
    // Zera e marca de novo para a barrinha de tempo do ponto atual recomeçar.
    const pontos = porId('destaquePontos').querySelectorAll('button')
    pontos.forEach((b) => b.setAttribute('aria-current', 'false'))
    void banner.offsetWidth
    pontos[atual]?.setAttribute('aria-current', 'true')
  }

  async function transicao(d, direcao) {
    const reduzido = reduzirMovimento()
    await carregarFoto(urlPublica(d.imagem))
    const sair = reduzido ? { opacity: 0 } : { opacity: 0, transform: `translateX(${-40 * direcao}px)` }
    await Promise.all([
      animate(partes(), sair, { duration: 0.22, ease: 'easeIn', delay: stagger(0.03) }).finished,
      animate(foto, { opacity: 0.35 }, { duration: 0.22 }).finished,
    ])
    preencher(d)
    const entrar = reduzido
      ? { opacity: [0, 1] }
      : { opacity: [0, 1], transform: [`translateX(${50 * direcao}px)`, 'none'] }
    await Promise.all([
      animate(partes(), entrar, { duration: 0.45, ease: SUAVE, delay: stagger(0.06) }).finished,
      animate(foto, reduzido ? { opacity: [0.35, 1] } : { opacity: [0.35, 1], transform: ['scale(1.12)', 'none'] }, { duration: 0.8, ease: SUAVE }).finished,
    ])
    // A Motion deixa o valor final no style; limpa para o CSS voltar a mandar.
    for (const el of [...partes(), foto]) ['opacity', 'transform'].forEach((p) => el.style.removeProperty(p))
  }

  function mostrar(i) {
    const anterior = atual
    atual = (i + lista.length) % lista.length
    if (atual === anterior) return
    marcarPonto()
    const direcao = i < anterior ? -1 : 1
    trocando = trocando.then(() => transicao(lista[atual], direcao)).catch(() => preencher(lista[atual]))
  }

  function agendar() {
    clearInterval(temporizador)
    banner.classList.remove('pausado')
    marcarPonto()
    if (lista.length > 1) temporizador = setInterval(() => mostrar(atual + 1), intervalo)
  }
  function pausar() {
    clearInterval(temporizador)
    banner.classList.add('pausado')
  }

  // Mouse em cima ou foco do teclado pausa; ao sair, recomeça o tempo do banner atual.
  banner.addEventListener('mouseenter', pausar)
  banner.addEventListener('mouseleave', agendar)
  banner.addEventListener('focusin', pausar)
  banner.addEventListener('focusout', (e) => { if (!banner.contains(e.relatedTarget)) agendar() })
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

  preencher(lista[0])
  agendar()
}
