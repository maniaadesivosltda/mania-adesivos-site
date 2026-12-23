// Animações da página inicial, com a biblioteca Motion (MIT, https://motion.dev):
// - montagem: na primeira visita ou ao recarregar (decidido no <head> do index.html, classe "montar"),
//   cada parte entra no lugar como um slide, em sequência (~1,4 s, sem bloquear o uso). Só com a página
//   no topo: se o navegador reabrir já rolada, só as seções à vista animam;
// - sempre: seções e cartões deslizam para o lugar ao rolar a página, barra de progresso da rolagem
//   e leve paralaxe na foto do "Sobre".
// Com "reduzir movimento" ligado no sistema, tudo continua, mas só aparecendo (sem deslizar).
import { animate, animateSequence } from 'motion/mini'
import { inView, scroll, stagger } from 'motion'
import { tirarSplash } from './splash.js'

const SUAVE = [0.2, 0.8, 0.3, 1]
const ENCAIXE = [0.34, 1.4, 0.5, 1] // passa um pouco do lugar e volta: "encaixa"

export const reduzirMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const todos = (seletor) => [...document.querySelectorAll(seletor)]

/** Ao terminar, a Motion deixa o valor final no style do elemento; tira para não travar os efeitos de :hover. */
const limpar = (elementos) => elementos.forEach((el) => ['opacity', 'transform', 'clip-path'].forEach((p) => el.style.removeProperty(p)))

/** Com movimento reduzido, fica só a transparência. */
const quadros = (movimento, reduzido) => (reduzido ? { opacity: [0, 1] } : { opacity: [0, 1], ...movimento })

// Partes da página na ordem em que entram ("em" = segundos desde o começo).
// Os mesmos seletores ficam escondidos pela classe "montar" em estilos/animacoes.css.
const MONTAGEM = [
  { alvo: '.barra-topo', em: 0, duracao: 0.3, mov: { transform: ['translateY(-100%)', 'none'] } },
  { alvo: '.cabecalho .marca', em: 0.08, duracao: 0.45, ease: ENCAIXE, mov: { transform: ['scale(.5) rotate(-8deg)', 'none'] } },
  { alvo: '.cabecalho .busca', em: 0.14, duracao: 0.4, mov: { transform: ['scaleX(.2)', 'none'] } },
  { alvo: '.acao-cabecalho', em: 0.2, duracao: 0.35, intervalo: 0.05, mov: { transform: ['translateX(40px)', 'none'] } },
  { alvo: '.btn-todas', em: 0.26, duracao: 0.35, mov: { transform: ['translateX(-110%)', 'none'] } },
  { alvo: '.links-categorias > *', em: 0.3, duracao: 0.3, intervalo: 0.025, mov: { transform: ['translateY(-14px)', 'none'] } },
  { alvo: '.destaque', em: 0.38, duracao: 0.6, mov: { transform: ['translateX(-80px)', 'none'], clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] } },
  { alvo: '.destaque-imagem', em: 0.42, duracao: 0.8, mov: { transform: ['scale(1.18)', 'none'] } },
  { alvo: '.destaque-lateral', em: 0.52, duracao: 0.55, mov: { transform: ['translateX(120px)', 'none'] } },
  { alvo: '.destaque-conteudo > *', em: 0.62, duracao: 0.4, intervalo: 0.06, mov: { transform: ['translateX(-40px)', 'none'] } },
  { alvo: '.destaque-lateral > *', em: 0.72, duracao: 0.35, intervalo: 0.07, mov: { transform: ['translateY(18px)', 'none'] } },
  { alvo: '.pontos', em: 0.8, duracao: 0.3, mov: { transform: ['translateY(10px)', 'none'] } },
  { alvo: '.beneficio', em: 0.85, duracao: 0.45, intervalo: 0.07, ease: ENCAIXE, mov: { transform: ['translateY(30px) scale(.92)', 'none'] } },
  { alvo: '.botao-whatsapp', em: 1.05, duracao: 0.4, ease: ENCAIXE, mov: { transform: ['scale(0)', 'none'] } },
]

function montarPagina(reduzido) {
  const sequencia = []
  const animados = []
  for (const etapa of MONTAGEM) {
    const elementos = todos(etapa.alvo)
    if (!elementos.length) continue
    animados.push(...elementos)
    sequencia.push([elementos, quadros(etapa.mov, reduzido), {
      at: etapa.em,
      duration: reduzido ? 0.3 : etapa.duracao,
      ease: etapa.ease ?? SUAVE,
      ...(etapa.intervalo ? { delay: stagger(etapa.intervalo) } : {}),
    }])
  }
  // Cria as animações (já no primeiro quadro) e só então mostra a página: nada pisca.
  const animacao = animateSequence(sequencia)
  document.documentElement.classList.remove('montar')
  return animacao.finished.then(() => limpar(animados))
}

// Ao rolar: títulos vêm da esquerda, blocos sobem e os itens das grades entram um depois do outro.
const AO_ROLAR = [
  { seletor: '.titulo-secao', mov: { transform: ['translateX(-50px)', 'none'] } },
  { seletor: '.faixa-editor, .faixa-3d, .sobre, .contato', mov: { transform: ['translateY(60px) scale(.97)', 'none'] } },
  { seletor: '.rodape-principal > *', mov: { transform: ['translateY(30px)', 'none'] } },
  { seletor: '.categorias, .produtos, .servicos, .portfolio, .equipe, .depoimentos', grade: true, mov: { transform: ['translateY(40px) scale(.94)', 'none'] } },
]

// Cada parte anima quando já entrou um pouco na tela (15% de folga embaixo), para a pessoa ver o movimento,
// e anima até o fim mesmo que a rolagem pare. Perto do fim da página, o que ainda faltar aparece de uma vez
// (a folga impediria o rodapé de chegar ao ponto de disparo).
const FOLGA = '0px 0px -15% 0px'

/** Esconde já as partes que vão aparecer ao rolar; devolve a função que começa a observar a rolagem. */
function prepararRevelar(reduzido) {
  const pendentes = new Map() // elemento observado -> { mov, grade }
  const revelar = (el) => {
    const opcoes = pendentes.get(el)
    if (!opcoes) return
    pendentes.delete(el)
    // Nas grades, pega os itens na hora: o conteúdo pode ter chegado depois (catálogo, depoimentos).
    const alvos = opcoes.grade ? [...el.children] : [el]
    const mostrar = () => {
      el.classList.remove('revelar', 'revelar-grade')
      limpar(alvos)
    }
    if (!alvos.length) return mostrar()
    animate(alvos, quadros(opcoes.mov, reduzido), {
      duration: reduzido ? 0.3 : 0.6,
      ease: SUAVE,
      ...(opcoes.grade ? { delay: stagger(0.07) } : {}),
    }).finished.then(mostrar, mostrar)
  }
  for (const { seletor, mov, grade } of AO_ROLAR) {
    for (const el of todos(seletor)) {
      el.classList.add(grade ? 'revelar-grade' : 'revelar')
      pendentes.set(el, { mov, grade })
    }
  }
  const noFim = () => {
    if (!pendentes.size) return removeEventListener('scroll', noFim)
    if (scrollY + innerHeight < document.documentElement.scrollHeight - 4) return
    for (const el of [...pendentes.keys()]) if (el.getBoundingClientRect().top < innerHeight) revelar(el)
  }
  return () => {
    for (const el of pendentes.keys()) inView(el, () => revelar(el), { margin: FOLGA })
    addEventListener('scroll', noFim, { passive: true })
    noFim()
  }
}

// Ligados à rolagem: barra de progresso no topo e a foto do "Sobre" com leve paralaxe.
function efeitosDeRolagem(reduzido) {
  const barra = document.createElement('div')
  barra.className = 'progresso-rolagem'
  barra.setAttribute('aria-hidden', 'true')
  document.body.append(barra)
  scroll(animate(barra, { transform: ['scaleX(0)', 'scaleX(1)'] }, { ease: 'linear' }))
  if (reduzido) return
  for (const foto of todos('.sobre img')) {
    scroll(animate(foto, { transform: ['translateY(-24px) scale(1.08)', 'translateY(24px) scale(1.08)'] }, { ease: 'linear' }),
      { target: foto.parentElement, offset: ['start end', 'end start'] })
  }
}

export async function iniciarAnimacoes() {
  const reduzido = reduzirMovimento()
  const raiz = document.documentElement
  const observarRolagem = prepararRevelar(reduzido)
  // Recarregar com a página rolada: o navegador volta para o mesmo ponto, e montar o topo ali só atrapalha.
  const noTopo = () => scrollY < 80
  let montar = raiz.classList.contains('montar') && noTopo()
  await tirarSplash({ subir: montar && !reduzido })
  montar = montar && noTopo()
  if (!montar) raiz.classList.remove('montar')
  // As seções só passam a ser observadas depois da montagem, para não brigar com ela.
  if (montar) await montarPagina(reduzido).catch(() => {})
  observarRolagem()
  efeitosDeRolagem(reduzido)
}
