// Página /admin/: painel da equipe. Seções pela âncora: #inicio, #pedidos, #orcamentos, #clientes.
// Só abre para papéis da equipe; o banco confere de novo em cada consulta (políticas "equipe").
import '@fontsource-variable/inter'
import '@fontsource-variable/saira/wght-italic.css'
import '../estilos/tokens.css'
import '../estilos/base.css'
import '../estilos/dialogos.css'
import '../estilos/acesso.css'
import '../estilos/conta.css'

import { porId, escaparHtml } from '../utils/html.js'
import { dinheiro, plural } from '../utils/formato.js'
import { inserirIcones, icone } from '../componentes/icones.js'
import { mostrarAviso } from '../componentes/aviso.js'
import { linkWhatsApp } from '../servicos/whatsapp.js'
import { sessaoAtual, aoMudarSessao, sair, loginDisponivel, modoDemo } from '../servicos/autenticacao.js'
import { meuPerfil, STATUS_PEDIDO, STATUS_ORCAMENTO } from '../servicos/conta.js'
import { todosPedidos, todosOrcamentos, todosClientes, alterarStatus, ehEquipe, NOME_PAPEL } from '../servicos/admin.js'
import { telefoneParaBanco, formatarTelefone, formatarCpf } from '../servicos/validacao.js'

const BASE = import.meta.env.BASE_URL
const conteudo = porId('conteudoConta')
const SECOES = { inicio: 'Visão geral', pedidos: 'Pedidos', orcamentos: 'Orçamentos', clientes: 'Clientes' }
let perfil = null
let filtroPedidos = 'abertos'

const data = (valor) => new Date(valor).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const etiqueta = (status, rotulos) => `<span class="etiqueta etiqueta-${escaparHtml(status)}">${escaparHtml(rotulos[status] ?? status)}</span>`
const titulo = (texto, acao = '') => `<div class="titulo-conta"><div><span class="risco">Painel da equipe</span><h1>${escaparHtml(texto)}</h1></div>${acao}</div>`
const vazio = (texto) => `<div class="estado-vazio">${texto}</div>`
const ABERTOS = ['novo', 'em_atendimento', 'em_producao', 'pronto']

/** Seletor de status; a mudança é salva na hora. */
const seletorStatus = (tipo, registro, rotulos) => `
  <label class="seletor-status"><span class="so-leitor">Status</span>
    <select data-status="${tipo}" data-id="${escaparHtml(registro.id)}">
      ${Object.entries(rotulos).map(([valor, nome]) => `<option value="${valor}" ${valor === registro.status ? 'selected' : ''}>${nome}</option>`).join('')}
    </select></label>`

function linkCliente(telefone, texto) {
  const numero = telefoneParaBanco(telefone)
  return numero ? `<a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${linkWhatsApp(numero, texto)}">${icone('whatsapp')}Chamar cliente</a>` : ''
}

// ---------- Visão geral ----------
async function secaoInicio() {
  const [pedidos, orcamentos, clientes] = await Promise.all([todosPedidos(), todosOrcamentos(), todosClientes()])
  const mes = new Date().toISOString().slice(0, 7)
  const doMes = pedidos.filter((p) => p.criado_em.startsWith(mes) && p.status !== 'cancelado')
  const conta = (lista, status) => lista.filter((x) => x.status === status).length
  conteudo.innerHTML = `
    ${titulo(`Olá, ${escaparHtml(perfil.nome.split(' ')[0])}!`)}
    <div class="numeros numeros-4">
      <a href="#pedidos"><b>${conta(pedidos, 'novo')}</b><span>pedidos novos</span></a>
      <a href="#pedidos"><b>${conta(pedidos, 'em_producao')}</b><span>em produção</span></a>
      <a href="#orcamentos"><b>${conta(orcamentos, 'novo')}</b><span>orçamentos novos</span></a>
      <a href="#clientes"><b>${clientes.length}</b><span>${clientes.length === 1 ? 'conta' : 'contas'}</span></a>
    </div>
    <div class="faturamento">${icone('store')}<span>Pedidos do mês: <b>${plural(doMes.length, 'pedido', 'pedidos')}</b> · <b>${dinheiro(doMes.reduce((s, p) => s + Number(p.subtotal), 0))}</b> <small>(valores do site, antes da confirmação da equipe)</small></span></div>
    <h2 class="subtitulo-conta">Pedidos em aberto</h2>
    ${listaPedidos(pedidos.filter((p) => ABERTOS.includes(p.status)).slice(0, 5)) || vazio('Nenhum pedido em aberto.')}`
}

// ---------- Pedidos ----------
function listaPedidos(pedidos) {
  if (!pedidos.length) return ''
  return `<div class="lista-conta">${pedidos.map((p) => `
    <details class="linha-conta">
      <summary>
        <span class="linha-titulo"><b>Pedido nº ${p.numero} · ${escaparHtml(p.cliente_nome)}</b><small>${data(p.criado_em)} · ${plural(p.pedido_itens.length, 'item', 'itens')}${p.cliente_id ? '' : ' · sem conta'}</small></span>
        ${etiqueta(p.status, STATUS_PEDIDO)}
        <b class="linha-valor">${dinheiro(p.subtotal)}</b>
        ${icone('chevron-down', 'icone icone-p seta')}
      </summary>
      <ul class="itens-pedido">${p.pedido_itens.map((i) => `
        <li><span><b>${escaparHtml(i.produto_nome)}</b> — ${i.quantidade}x<small>${escaparHtml(i.tamanho)} • ${escaparHtml(i.acabamento)} • ${escaparHtml(i.arte)}${i.arquivo ? ` • arquivo: ${escaparHtml(i.arquivo)}` : ''}</small></span>
          <b>${dinheiro(i.preco_unitario * i.quantidade + Number(i.taxa_arte || 0))}</b></li>`).join('')}
      </ul>
      <p class="texto-suave texto-pequeno">WhatsApp: ${escaparHtml(p.cliente_telefone)} · ${p.entrega === 'entrega' ? `Entrega: ${escaparHtml(p.endereco)}` : 'Retirada na Mania'}${p.observacoes ? ` · Obs.: ${escaparHtml(p.observacoes)}` : ''}</p>
      <div class="acoes-admin">
        ${seletorStatus('pedido', p, STATUS_PEDIDO)}
        ${linkCliente(p.cliente_telefone, `Olá, ${p.cliente_nome.split(' ')[0]}! Aqui é da Mania Adesivos, sobre o seu pedido nº ${p.numero}.`)}
      </div>
    </details>`).join('')}</div>`
}

async function secaoPedidos() {
  const pedidos = await todosPedidos()
  const filtros = { abertos: 'Em aberto', todos: 'Todos', entregue: 'Entregues', cancelado: 'Cancelados' }
  const visiveis = pedidos.filter((p) =>
    filtroPedidos === 'todos' ? true : filtroPedidos === 'abertos' ? ABERTOS.includes(p.status) : p.status === filtroPedidos)
  conteudo.innerHTML = titulo('Pedidos') + `
    <div class="filtros-admin" role="group" aria-label="Filtrar pedidos">${Object.entries(filtros).map(([v, n]) =>
      `<button type="button" class="chip" data-filtro="${v}" aria-pressed="${v === filtroPedidos}">${n}</button>`).join('')}</div>
    ${listaPedidos(visiveis) || vazio('Nenhum pedido aqui.')}`
  conteudo.querySelectorAll('[data-filtro]').forEach((b) => b.addEventListener('click', () => { filtroPedidos = b.dataset.filtro; secaoPedidos() }))
}

// ---------- Orçamentos ----------
async function secaoOrcamentos() {
  const [orcamentos, clientes] = await Promise.all([todosOrcamentos(), todosClientes()])
  const porId_ = new Map(clientes.map((c) => [c.id, c]))
  conteudo.innerHTML = titulo('Orçamentos') + (orcamentos.length ? `<div class="lista-conta">${orcamentos.map((o) => {
    const cliente = porId_.get(o.cliente_id)
    return `
    <details class="linha-conta">
      <summary>
        <span class="linha-titulo"><b>Orçamento nº ${o.numero} · ${escaparHtml(o.nome)}</b><small>${data(o.criado_em)} · ${escaparHtml(o.servico)}</small></span>
        ${etiqueta(o.status, STATUS_ORCAMENTO)}
        ${icone('chevron-down', 'icone icone-p seta')}
      </summary>
      <p>${o.medidas ? `<b>Medidas:</b> ${escaparHtml(o.medidas)}<br>` : ''}${escaparHtml(o.detalhes)}${o.arquivo ? `<br><b>Arquivo:</b> ${escaparHtml(o.arquivo)}` : ''}</p>
      <p class="texto-suave texto-pequeno">${cliente ? `Conta: ${escaparHtml(cliente.email)} · WhatsApp: ${escaparHtml(formatarTelefone(cliente.telefone))}` : 'Enviado sem conta: o contato chegou pelo WhatsApp.'}</p>
      <div class="acoes-admin">
        ${seletorStatus('orcamento', o, STATUS_ORCAMENTO)}
        ${cliente ? linkCliente(formatarTelefone(cliente.telefone), `Olá, ${o.nome.split(' ')[0]}! Aqui é da Mania Adesivos, sobre o seu orçamento nº ${o.numero}.`) : ''}
      </div>
    </details>`
  }).join('')}</div>` : vazio('Nenhum orçamento ainda.'))
}

// ---------- Clientes ----------
async function secaoClientes() {
  const clientes = await todosClientes()
  conteudo.innerHTML = titulo('Clientes') + (clientes.length ? `
    <div class="tabela-rolagem"><table class="tabela-admin">
      <thead><tr><th>Nome</th><th>Contato</th><th>CPF</th><th>Papel</th><th>Pedidos</th></tr></thead>
      <tbody>${clientes.map((c) => `
        <tr><td><b>${escaparHtml(c.nome || '—')}</b>${c.ativo === false ? ' <small>(inativo)</small>' : ''}</td>
          <td>${escaparHtml(c.email)}<br><small>${escaparHtml(formatarTelefone(c.telefone) || '—')}</small></td>
          <td>${c.cpf ? escaparHtml(formatarCpf(c.cpf)) : '—'}</td>
          <td>${escaparHtml(NOME_PAPEL[c.papel] ?? c.papel)}</td>
          <td>${c.pedidos}</td></tr>`).join('')}
      </tbody></table></div>
    <p class="texto-suave texto-pequeno">Papéis da equipe são definidos pela Mania no banco (Supabase Studio).</p>` : vazio('Nenhuma conta ainda.'))
}

// ---------- Navegação ----------
const PAGINAS = { inicio: secaoInicio, pedidos: secaoPedidos, orcamentos: secaoOrcamentos, clientes: secaoClientes }

async function mostrarSecao() {
  const secao = location.hash.slice(1) in PAGINAS ? location.hash.slice(1) : 'inicio'
  document.title = `${SECOES[secao]} | Painel da equipe | Mania Adesivos`
  document.querySelectorAll('[data-secao]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.secao === secao))
  abrirMenu(false)
  conteudo.innerHTML = '<p class="estado-carregando">Carregando…</p>'
  try {
    await PAGINAS[secao]()
  } catch {
    conteudo.innerHTML = titulo(SECOES[secao]) + '<div class="estado-erro">Não foi possível carregar agora. Atualize a página para tentar de novo.</div>'
  }
}

function abrirMenu(abrir) {
  porId('menuConta').classList.toggle('aberto', abrir)
  porId('botaoMenuConta').setAttribute('aria-expanded', String(abrir))
}

const irParaLogin = () => location.replace(`${BASE}entrar/?voltar=${encodeURIComponent(location.pathname + location.hash)}`)

async function iniciar() {
  inserirIcones()
  if (!loginDisponivel) return location.replace(`${BASE}entrar/`)
  if (!(await sessaoAtual())) return irParaLogin()
  perfil = await meuPerfil().catch(() => null)
  if (!perfil) return irParaLogin()
  if (!ehEquipe(perfil)) {
    conteudo.innerHTML = titulo('Acesso restrito') + `<div class="estado-vazio">Esta área é só para a equipe da Mania.<br><br><a class="btn" href="${BASE}conta/">Ir para Minha conta</a></div>`
    porId('menuConta').classList.add('oculto')
    return
  }
  porId('quemSou').innerHTML = `<span class="avatar">${escaparHtml(perfil.nome.trim()[0]?.toUpperCase() ?? '?')}</span>
    <span><b>${escaparHtml(perfil.nome)}</b><small>${escaparHtml(NOME_PAPEL[perfil.papel])}${modoDemo ? ' · demonstração' : ''}</small></span>`
  porId('botaoMenuConta').addEventListener('click', () => abrirMenu(!porId('menuConta').classList.contains('aberto')))
  porId('sairConta').addEventListener('click', async () => { await sair(); location.replace(BASE) })
  aoMudarSessao((sessao, evento) => { if (evento === 'SIGNED_OUT') location.replace(BASE) })
  conteudo.addEventListener('change', async (e) => {
    const seletor = e.target.closest('[data-status]')
    if (!seletor) return
    seletor.disabled = true
    try {
      await alterarStatus(seletor.dataset.status, seletor.dataset.id, seletor.value)
      mostrarAviso('Status atualizado')
      await mostrarSecao()
    } catch (erro) {
      mostrarAviso(erro.message)
      seletor.disabled = false
    }
  })
  window.addEventListener('hashchange', mostrarSecao)
  mostrarSecao()
}

iniciar()
