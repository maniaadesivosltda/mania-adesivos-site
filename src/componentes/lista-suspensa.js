// Lista suspensa estilizada para qualquer <select> do site (sem precisar mudar o HTML de cada tela).
// O <select> continua sendo a fonte do valor: formulários, "change" e leitores de tela seguem funcionando.
// Só a lista que abre é trocada, e só com mouse/caneta (no celular o seletor nativo já é bom).
// Para manter o nativo num caso específico: <select data-nativo>.

const ponteiroFino = matchMedia('(pointer: fine)')
let aberta = null // { select, lista, ativo }
let contador = 0

const usaLista = (el) => el instanceof HTMLSelectElement && !el.multiple && !(el.size > 1) && !el.disabled
  && !el.hasAttribute('data-nativo') && ponteiroFino.matches

const opcoesDe = (select) => [...select.options]

function montar(select) {
  const lista = document.createElement('div')
  lista.className = 'lista-suspensa'
  lista.setAttribute('role', 'listbox')
  lista.tabIndex = -1
  lista.id = `lista-suspensa-${++contador}`
  const rotulo = select.getAttribute('aria-label') || select.labels?.[0]?.textContent?.trim()
  if (rotulo) lista.setAttribute('aria-label', rotulo)
  if ('popover' in HTMLElement.prototype) lista.popover = 'manual' // fica acima de janelas (dialog) abertas

  let grupoAtual = null
  opcoesDe(select).forEach((opcao, indice) => {
    const grupo = opcao.parentElement instanceof HTMLOptGroupElement ? opcao.parentElement : null
    if (grupo !== grupoAtual) {
      grupoAtual = grupo
      if (grupo) {
        const titulo = document.createElement('div')
        titulo.className = 'lista-suspensa-grupo'
        titulo.textContent = grupo.label
        titulo.setAttribute('role', 'presentation')
        lista.append(titulo)
      }
    }
    const item = document.createElement('div')
    item.className = 'lista-suspensa-opcao'
    item.id = `${lista.id}-${indice}`
    item.setAttribute('role', 'option')
    item.dataset.indice = indice
    item.textContent = opcao.textContent
    if (opcao.style.fontFamily) item.style.fontFamily = opcao.style.fontFamily
    if (opcao.disabled) item.setAttribute('aria-disabled', 'true')
    item.setAttribute('aria-selected', String(opcao.selected))
    lista.append(item)
  })
  return lista
}

function posicionar() {
  if (!aberta) return
  const { select, lista } = aberta
  const r = select.getBoundingClientRect()
  const margem = 8
  lista.style.minWidth = `${Math.max(r.width, 160)}px`
  lista.style.maxHeight = ''
  const altura = Math.min(lista.scrollHeight, 320)
  const abaixo = innerHeight - r.bottom - margem
  const acima = r.top - margem
  const paraCima = abaixo < Math.min(altura, 200) && acima > abaixo
  const espaco = paraCima ? acima : abaixo
  lista.style.maxHeight = `${Math.max(120, Math.min(320, espaco - 4))}px`
  const largura = lista.offsetWidth
  lista.style.left = `${Math.max(margem, Math.min(r.left, innerWidth - largura - margem))}px`
  lista.style.top = paraCima ? `${Math.max(margem, r.top - 4 - lista.offsetHeight)}px` : `${r.bottom + 4}px`
}

function itens() {
  return aberta ? [...aberta.lista.querySelectorAll('.lista-suspensa-opcao:not([aria-disabled="true"])')] : []
}

function ativar(item) {
  if (!aberta || !item) return
  aberta.lista.querySelector('.ativo')?.classList.remove('ativo')
  item.classList.add('ativo')
  aberta.lista.setAttribute('aria-activedescendant', item.id)
  item.scrollIntoView({ block: 'nearest' })
}

function abrir(select) {
  fechar()
  const lista = montar(select)
  const pai = select.closest('dialog[open]') ?? document.body
  pai.append(lista)
  if (lista.popover) lista.showPopover()
  aberta = { select, lista }
  select.classList.add('lista-aberta')
  select.setAttribute('aria-expanded', 'true')
  posicionar()
  ativar(lista.querySelector('[aria-selected="true"]:not([aria-disabled="true"])') ?? itens()[0])
  lista.focus({ preventScroll: true })

  lista.addEventListener('pointermove', (e) => {
    const item = e.target.closest('.lista-suspensa-opcao:not([aria-disabled="true"])')
    if (item && !item.classList.contains('ativo')) ativar(item)
  })
  lista.addEventListener('click', (e) => {
    const item = e.target.closest('.lista-suspensa-opcao:not([aria-disabled="true"])')
    if (item) escolher(item)
  })
  lista.addEventListener('keydown', teclado)
  lista.addEventListener('focusout', (e) => { if (!lista.contains(e.relatedTarget)) fechar(false) })
}

function escolher(item) {
  const { select } = aberta
  const indice = Number(item.dataset.indice)
  fechar()
  if (select.selectedIndex === indice) return
  select.selectedIndex = indice
  select.dispatchEvent(new Event('input', { bubbles: true }))
  select.dispatchEvent(new Event('change', { bubbles: true }))
}

function fechar(devolverFoco = true) {
  if (!aberta) return
  const { select, lista } = aberta
  aberta = null
  select.classList.remove('lista-aberta')
  select.removeAttribute('aria-expanded')
  if (lista.popover && lista.matches(':popover-open')) lista.hidePopover()
  lista.remove()
  if (devolverFoco) select.focus({ preventScroll: true })
}

let busca = ''
let temporizadorBusca
function teclado(e) {
  const lista = itens()
  const atual = lista.indexOf(aberta.lista.querySelector('.ativo'))
  const ir = (i) => { e.preventDefault(); ativar(lista[Math.max(0, Math.min(lista.length - 1, i))]) }
  switch (e.key) {
    case 'ArrowDown': return ir(atual + 1)
    case 'ArrowUp': return ir(atual - 1)
    case 'Home': return ir(0)
    case 'End': return ir(lista.length - 1)
    case 'PageDown': return ir(atual + 8)
    case 'PageUp': return ir(atual - 8)
    case 'Enter':
    case ' ':
      e.preventDefault()
      if (lista[atual]) escolher(lista[atual])
      return
    case 'Escape':
      e.preventDefault()
      e.stopPropagation() // não fecha a janela (dialog) em volta
      return fechar()
    case 'Tab':
      return fechar()
    default:
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // Digitar letras pula para a opção que começa com elas.
        busca += e.key.toLowerCase()
        clearTimeout(temporizadorBusca)
        temporizadorBusca = setTimeout(() => { busca = '' }, 600)
        const achado = lista.find((i) => i.textContent.trim().toLowerCase().startsWith(busca))
        if (achado) ativar(achado)
      }
  }
}

// Delegação no documento: vale para selects criados depois (painel, editor).
document.addEventListener('mousedown', (e) => {
  const select = e.target.closest?.('select')
  if (aberta && !aberta.lista.contains(e.target) && e.target !== aberta.select) fechar(false)
  if (e.button !== 0 || !usaLista(select)) return
  e.preventDefault() // impede a lista nativa
  if (aberta?.select === select) return fechar()
  select.focus({ preventScroll: true })
  abrir(select)
}, true)

document.addEventListener('keydown', (e) => {
  const select = e.target
  if (!usaLista(select) || aberta) return
  if (e.key === ' ' || e.key === 'Enter' || (e.altKey && e.key === 'ArrowDown') || e.key === 'F4') {
    e.preventDefault()
    abrir(select)
  }
}, true)

addEventListener('resize', () => fechar(false))
document.addEventListener('scroll', (e) => { if (aberta && !aberta.lista.contains(e.target)) posicionar() }, true)
