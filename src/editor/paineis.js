// Painéis recolhíveis do editor (como os "dockers" do Corel) e modo simples/avançado.
// O estado (abertos, coluna recolhida e modo) fica no navegador.

const CHAVE_PAINEIS = 'mania-editor-paineis'
const CHAVE_MODO = 'mania-editor-modo'

const ler = (chave, padrao) => { try { return JSON.parse(localStorage.getItem(chave)) ?? padrao } catch { return padrao } }
const gravar = (chave, valor) => { try { localStorage.setItem(chave, JSON.stringify(valor)) } catch { /* sem armazenamento */ } }

/** Liga os painéis da coluna da direita. Devolve abrir(nome) para outras partes abrirem um painel. */
export function configurarPaineis(dock) {
  const estado = ler(CHAVE_PAINEIS, { recolhido: false, abertos: {} })
  const recolher = dock.querySelector('#recolherDock')

  function aplicarPainel(secao, aberto) {
    const cabeca = secao.querySelector('.cabeca-painel')
    cabeca.setAttribute('aria-expanded', String(aberto))
    secao.classList.toggle('fechado', !aberto)
  }

  function aplicarDock() {
    dock.classList.toggle('recolhido', estado.recolhido)
    recolher.setAttribute('aria-expanded', String(!estado.recolhido))
    recolher.title = estado.recolhido ? 'Abrir painéis' : 'Recolher painéis'
    recolher.querySelector('use').setAttribute('href', estado.recolhido ? '#i-panel-right-open' : '#i-panel-right-close')
  }

  for (const secao of dock.querySelectorAll('.painel-dock')) {
    const nome = secao.dataset.painel
    const padrao = secao.querySelector('.cabeca-painel').getAttribute('aria-expanded') === 'true'
    aplicarPainel(secao, estado.abertos[nome] ?? padrao)
    secao.querySelector('.cabeca-painel').addEventListener('click', () => {
      if (estado.recolhido) { // coluna recolhida: o ícone abre a coluna já com este painel
        estado.recolhido = false
        aplicarDock()
        abrir(nome)
        return
      }
      const aberto = secao.classList.contains('fechado')
      estado.abertos[nome] = aberto
      aplicarPainel(secao, aberto)
      gravar(CHAVE_PAINEIS, estado)
    })
  }
  recolher.addEventListener('click', () => {
    estado.recolhido = !estado.recolhido
    aplicarDock()
    gravar(CHAVE_PAINEIS, estado)
  })
  aplicarDock()

  function abrir(nome) {
    const secao = dock.querySelector(`[data-painel="${nome}"]`)
    if (!secao) return
    if (estado.recolhido) { estado.recolhido = false; aplicarDock() }
    estado.abertos[nome] = true
    aplicarPainel(secao, true)
    gravar(CHAVE_PAINEIS, estado)
    secao.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
  return { abrir }
}

/** Modo simples (cliente) ou avançado (profissional): a classe no <html> esconde o que é .so-avancado. */
export function configurarModo(aoMudar) {
  const botoes = document.querySelectorAll('[data-modo]')
  const aplicar = (modo) => {
    document.documentElement.classList.toggle('modo-avancado', modo === 'avancado')
    botoes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modo === modo)))
    gravar(CHAVE_MODO, modo)
    aoMudar?.(modo)
  }
  botoes.forEach((b) => b.addEventListener('click', () => aplicar(b.dataset.modo)))
  aplicar(ler(CHAVE_MODO, 'simples'))
}

export const modoAvancado = () => document.documentElement.classList.contains('modo-avancado')
