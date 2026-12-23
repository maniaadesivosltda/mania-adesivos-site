// Painel "Elementos e modelos": modelos prontos, ícones vetoriais (Lucide, ISC) e a simulação da arte no produto.
import { MODELOS } from './modelos.js'
import { carregarFonte } from './fontes.js'
import { urlPublica } from '../utils/caminhos.js'

// Ícones entram no pacote como texto SVG (só estes, ~20 KB).
const ARQUIVOS_ICONES = import.meta.glob(
  '../../node_modules/lucide-static/icons/{star,heart,crown,flame,sparkles,zap,award,thumbs-up,smile,sun,leaf,paw-print,dog,cat,baby,cake,coffee,pizza,gift,tag,percent,badge-percent,shopping-bag,store,truck,car,phone,message-circle,mail,map-pin,clock,globe,wifi,camera,music,megaphone,scissors,wrench,hammer,house}.svg',
  { query: '?raw', import: 'default', eager: true },
)
const ICONES = Object.entries(ARQUIVOS_ICONES)
  .map(([caminho, svg]) => ({ id: caminho.split('/').pop().replace('.svg', ''), svg: svg.replace(/<!--[\s\S]*?-->/g, '').trim() }))
  .sort((a, b) => a.id.localeCompare(b.id))

const NOMES_ICONES = {
  star: 'Estrela', heart: 'Coração', crown: 'Coroa', flame: 'Fogo', sparkles: 'Brilho', zap: 'Raio', award: 'Prêmio', 'thumbs-up': 'Joinha',
  smile: 'Sorriso', sun: 'Sol', leaf: 'Folha', 'paw-print': 'Pata', dog: 'Cachorro', cat: 'Gato', baby: 'Bebê', cake: 'Bolo', coffee: 'Café',
  pizza: 'Pizza', gift: 'Presente', tag: 'Etiqueta', percent: 'Porcentagem', 'badge-percent': 'Selo de desconto', 'shopping-bag': 'Sacola',
  store: 'Loja', truck: 'Caminhão', car: 'Carro', phone: 'Telefone', 'message-circle': 'Mensagem', mail: 'E-mail', 'map-pin': 'Localização',
  clock: 'Relógio', globe: 'Site', wifi: 'Wi-Fi', camera: 'Câmera', music: 'Música', megaphone: 'Megafone', scissors: 'Tesoura',
  wrench: 'Chave', hammer: 'Martelo', house: 'Casa',
}

/** SVG do ícone pronto para a arte: cor sólida no lugar de currentColor. */
export const svgDoIcone = (svg, cor) => svg.replace(/currentColor/g, cor).replace(/\sclass="[^"]*"/, '')

export function criarBiblioteca({ tela, elemento, formato, corAtual, aviso, escapar }) {
  elemento.innerHTML = `
    <details open><summary>Modelos prontos</summary><div class="opcoes-cor">
      <p class="texto-suave texto-pequeno">Trocam o que está na arte. Depois é só mudar os textos.</p>
      <div class="grade-modelos">${Object.entries(MODELOS).map(([id, m]) => `
        <button type="button" class="cartao-modelo" data-modelo="${id}" style="--fundo-modelo:${m.previa.fundo};--cor-modelo:${m.previa.cor}">
          <span class="previa-modelo" style="font-family:'${m.previa.fonte}', sans-serif">Aa</span><small>${escapar(m.nome)}</small></button>`).join('')}
      </div>
    </div></details>
    <details><summary>Elementos</summary><div class="opcoes-cor">
      <p class="texto-suave texto-pequeno">Entram na cor escolhida no painel Cor e continuam vetoriais.</p>
      <div class="grade-icones">${ICONES.map((i) => `
        <button type="button" class="botao-icone-elemento" data-elemento="${i.id}" title="${escapar(NOMES_ICONES[i.id] ?? i.id)}" aria-label="${escapar(NOMES_ICONES[i.id] ?? i.id)}">${i.svg}</button>`).join('')}
      </div>
    </div></details>
    <details><summary>Ver no produto</summary><div class="opcoes-cor">
      <p class="texto-suave texto-pequeno">Uma simulação para ter ideia do resultado.</p>
      <button type="button" class="btn btn-claro" data-mockup>Ver a arte no produto</button>
    </div></details>
    <dialog class="dialogo-mockup" aria-labelledby="tituloMockup">
      <div class="topo-mockup"><h2 id="tituloMockup"></h2><button type="button" class="btn btn-claro" data-fechar-mockup>Fechar</button></div>
      <figure class="cena-mockup"><img class="foto-mockup" alt=""><img class="arte-mockup" alt="Sua arte"></figure>
      <p class="texto-suave texto-pequeno">Simulação ilustrativa: a foto é do tipo de produto, não da sua peça; tamanho e posição podem variar.</p>
    </dialog>`

  const dialogo = elemento.querySelector('.dialogo-mockup')

  async function aplicar(id) {
    const modelo = MODELOS[id]
    const temArte = tela.temConteudo()
    if (temArte && !confirm(`Usar o modelo "${modelo.nome}"? O que está na arte agora será trocado (dá para desfazer com Ctrl+Z).`)) return
    await Promise.all(modelo.fontes.map((f) => carregarFonte(f).catch(() => {})))
    const { objetos, fundo } = modelo.montar(tela.area())
    tela.aplicarModelo(objetos, fundo)
    aviso(`Modelo "${modelo.nome}" aplicado: clique duas vezes num texto para trocar.`)
  }

  async function inserirIcone(id) {
    const icone = ICONES.find((i) => i.id === id)
    await tela.adicionarSvg(svgDoIcone(icone.svg, corAtual()), { largura: 0.3, nome: NOMES_ICONES[id] ?? id })
  }

  function abrirMockup() {
    if (!tela.temConteudo()) return aviso('Adicione algo à arte primeiro.')
    const produto = formato.produto()
    dialogo.querySelector('h2').textContent = produto ? `Sua arte em: ${produto.nome}` : 'Sua arte'
    const foto = dialogo.querySelector('.foto-mockup')
    foto.src = produto?.imagem ? urlPublica(produto.imagem) : ''
    foto.hidden = !produto?.imagem
    dialogo.querySelector('.arte-mockup').src = tela.previa(900)
    dialogo.showModal()
  }

  elemento.addEventListener('click', (e) => {
    const alvo = e.target.closest('[data-modelo], [data-elemento], [data-mockup], [data-fechar-mockup]')
    if (!alvo) return
    const falhou = (erro) => aviso(erro?.message || 'Não foi possível concluir.')
    if (alvo.dataset.modelo) aplicar(alvo.dataset.modelo).catch(falhou)
    else if (alvo.dataset.elemento) inserirIcone(alvo.dataset.elemento).catch(falhou)
    else if (alvo.hasAttribute('data-mockup')) abrirMockup()
    else dialogo.close()
  })
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close() })
}
