// Página /admin/: painel da equipe. Seções pela âncora: #inicio, #pedidos, #orcamentos, #clientes.
// Só abre para papéis da equipe; o banco confere de novo em cada consulta (políticas "equipe").
import '@fontsource-variable/inter'
import '@fontsource-variable/saira/wght-italic.css'
import '../estilos/tokens.css'
import '../estilos/base.css'
import '../estilos/dialogos.css'
import '../estilos/admin.css'

import { porId, escaparHtml } from '../utils/html.js'
import { dinheiro, plural } from '../utils/formato.js'
import { inserirIcones, icone } from '../componentes/icones.js'
import { mostrarAviso } from '../componentes/aviso.js'
import { linkWhatsApp } from '../servicos/whatsapp.js'
import { sessaoAtual, aoMudarSessao, sair, loginDisponivel, modoDemo } from '../servicos/autenticacao.js'
import { meuPerfil, STATUS_PEDIDO, STATUS_ORCAMENTO } from '../servicos/conta.js'
import { todosPedidos, todosOrcamentos, todosClientes, alterarStatus, ehEquipe, NOME_PAPEL } from '../servicos/admin.js'
import { telefoneParaBanco, formatarTelefone, formatarCpf, apenasDigitos } from '../servicos/validacao.js'

const BASE = import.meta.env.BASE_URL
const conteudo = porId('conteudoAdmin')
const dialogo = porId('dialogoAdmin')
const SECOES = { inicio: 'Visão geral', pedidos: 'Pedidos', orcamentos: 'Orçamentos', clientes: 'Clientes' }
const ABERTOS = ['novo', 'em_atendimento', 'em_producao', 'pronto']
const FILTROS_PEDIDO = { abertos: 'Em aberto', novo: 'Recebidos', em_producao: 'Em produção', pronto: 'Prontos', entregue: 'Entregues', cancelado: 'Cancelados', todos: 'Todos' }
const FILTROS_ORCAMENTO = { todos: 'Todos', novo: 'A responder', respondido: 'Respondidos', aprovado: 'Aprovados', recusado: 'Recusados' }

const estado = { pedidos: [], orcamentos: [], clientes: [], filtroPedidos: 'abertos', filtroOrcamentos: 'todos', busca: '', aberto: null }
let perfil = null

// ---------- Utilidades de tela ----------
const dataCurta = (valor) => new Date(valor).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
const dataTabela = (valor) => new Date(valor).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ' ·')
const dataHora = (valor) => new Date(valor).toLocaleString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const etiqueta = (status, rotulos) => `<span class="etiqueta etiqueta-${escaparHtml(status)}">${escaparHtml(rotulos[status] ?? status)}</span>`
const vazio = (texto) => `<div class="estado-vazio">${texto}</div>`
const inicial = (nome = '') => escaparHtml(nome.trim()[0]?.toUpperCase() ?? '?')
const semAcento = (texto = '') => String(texto ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Confere a busca do topo contra os textos e números do registro. */
function combina(...campos) {
  const termo = semAcento(estado.busca.trim())
  if (!termo) return true
  const digitos = apenasDigitos(termo)
  return campos.some((c) => semAcento(c).includes(termo) || (digitos.length >= 2 && apenasDigitos(String(c ?? '')).includes(digitos)))
}

const seletorStatus = (tipo, registro, rotulos) => `
  <label class="seletor-status"><span class="so-leitor">Status do ${tipo === 'pedido' ? 'pedido' : 'orçamento'} nº ${registro.numero}</span>
    <select data-status="${tipo}" data-id="${escaparHtml(registro.id)}" class="status-${escaparHtml(registro.status)}">
      ${Object.entries(rotulos).map(([valor, nome]) => `<option value="${valor}" ${valor === registro.status ? 'selected' : ''}>${nome}</option>`).join('')}
    </select></label>`

function botaoWhatsApp(telefone, texto, rotulo = '') {
  const numero = telefoneParaBanco(telefone)
  if (!numero) return ''
  return `<a class="btn btn-whatsapp ${rotulo ? '' : 'btn-icone'}" target="_blank" rel="noopener" href="${linkWhatsApp(numero, texto)}" aria-label="Chamar no WhatsApp">${icone('whatsapp')}${rotulo}</a>`
}
const mensagemPedido = (p) => `Olá, ${p.cliente_nome.split(' ')[0]}! Aqui é da Mania Adesivos, sobre o seu pedido nº ${p.numero}.`
const mensagemOrcamento = (o) => `Olá, ${o.nome.split(' ')[0]}! Aqui é da Mania Adesivos, sobre o seu orçamento nº ${o.numero}.`
const clientePorId = (id) => estado.clientes.find((c) => c.id === id)

function chips(filtros, atual, contar, nome) {
  return `<div class="admin-filtros" role="group" aria-label="Filtrar">${Object.entries(filtros).map(([valor, rotulo]) =>
    `<button type="button" class="chip" data-${nome}="${valor}" aria-pressed="${valor === atual}">${rotulo}<span>${contar(valor)}</span></button>`).join('')}</div>`
}

// ---------- Dados ----------
async function carregar() {
  const [pedidos, orcamentos, clientes] = await Promise.all([todosPedidos(), todosOrcamentos(), todosClientes()])
  Object.assign(estado, { pedidos, orcamentos, clientes })
  const novos = { contadorPedidos: pedidos, contadorOrcamentos: orcamentos }
  for (const [id, lista] of Object.entries(novos)) {
    const total = lista.filter((x) => x.status === 'novo').length
    porId(id).textContent = total
    porId(id).classList.toggle('oculto', !total)
  }
}

// ---------- Visão geral ----------
function secaoInicio() {
  const { pedidos, orcamentos, clientes } = estado
  const mes = new Date().toISOString().slice(0, 7)
  const doMes = pedidos.filter((p) => p.criado_em.startsWith(mes) && p.status !== 'cancelado')
  const conta = (lista, status) => lista.filter((x) => x.status === status).length
  const cartoes = [
    { href: '#pedidos', cor: 'vermelho', icone: 'package', numero: conta(pedidos, 'novo'), rotulo: 'Pedidos novos', nota: 'aguardando atendimento' },
    { href: '#pedidos', cor: 'amarelo', icone: 'printer', numero: conta(pedidos, 'em_producao'), rotulo: 'Em produção', nota: `${plural(conta(pedidos, 'pronto'), 'pronto', 'prontos')} para entregar` },
    { href: '#orcamentos', cor: 'azul', icone: 'clipboard-list', numero: conta(orcamentos, 'novo'), rotulo: 'Orçamentos a responder', nota: `${orcamentos.length} no total` },
    { href: '#pedidos', cor: 'verde', icone: 'trending-up', numero: dinheiro(doMes.reduce((s, p) => s + Number(p.subtotal), 0)), rotulo: 'Vendas do mês', nota: `${plural(doMes.length, 'pedido', 'pedidos')} pelo site` },
  ]
  const recentes = clientes.filter((c) => c.papel === 'cliente')
    .sort((a, b) => String(b.criado_em ?? '').localeCompare(String(a.criado_em ?? ''))).slice(0, 5)
  conteudo.innerHTML = `
    <section class="admin-kpis" aria-label="Resumo">${cartoes.map((c) => `
      <a class="admin-kpi kpi-${c.cor}" href="${c.href}">
        <span class="admin-kpi-icone">${icone(c.icone)}</span>
        <b>${c.numero}</b><span>${c.rotulo}</span><small>${c.nota}</small>
      </a>`).join('')}
    </section>

    <section class="admin-bloco">
      <div class="admin-bloco-topo"><h2>Fluxo de produção</h2><a class="btn-texto" href="#pedidos">Ver pedidos ${icone('chevron-right', 'icone icone-p')}</a></div>
      <div class="admin-fluxo">${ABERTOS.map((status) => {
        const lista = pedidos.filter((p) => p.status === status)
        return `
        <div class="admin-coluna coluna-${status}">
          <h3>${STATUS_PEDIDO[status]}<span>${lista.length}</span></h3>
          ${lista.slice(0, 4).map((p) => `
            <button type="button" class="admin-cartao-pedido" data-abrir-pedido="${escaparHtml(p.id)}">
              <b>nº ${p.numero} · ${escaparHtml(p.cliente_nome)}</b>
              <small>${escaparHtml(p.pedido_itens.map((i) => i.produto_nome).join(', '))}</small>
              <span>${dataCurta(p.criado_em)} · ${p.entrega === 'entrega' ? 'Entrega' : 'Retirada'}<b>${dinheiro(p.subtotal)}</b></span>
            </button>`).join('') || '<p class="admin-coluna-vazia">Nada aqui</p>'}
          ${lista.length > 4 ? `<a class="btn-texto" href="#pedidos">+ ${lista.length - 4}</a>` : ''}
        </div>`
      }).join('')}</div>
    </section>

    <div class="admin-duas">
      <section class="admin-bloco">
        <div class="admin-bloco-topo"><h2>Últimos orçamentos</h2><a class="btn-texto" href="#orcamentos">Ver todos ${icone('chevron-right', 'icone icone-p')}</a></div>
        ${orcamentos.length ? `<ul class="admin-lista">${orcamentos.slice(0, 5).map((o) => `
          <li><button type="button" data-abrir-orcamento="${escaparHtml(o.id)}">
            <span class="admin-avatar">${inicial(o.nome)}</span>
            <span class="admin-lista-texto"><b>${escaparHtml(o.nome)}</b><small>nº ${o.numero} · ${escaparHtml(o.servico)} · ${dataCurta(o.criado_em)}</small></span>
            ${etiqueta(o.status, STATUS_ORCAMENTO)}
          </button></li>`).join('')}</ul>` : vazio('Nenhum orçamento ainda.')}
      </section>
      <section class="admin-bloco">
        <div class="admin-bloco-topo"><h2>Clientes recentes</h2><a class="btn-texto" href="#clientes">Ver todos ${icone('chevron-right', 'icone icone-p')}</a></div>
        ${recentes.length ? `<ul class="admin-lista">${recentes.map((c) => `
          <li><a href="#clientes">
            <span class="admin-avatar">${inicial(c.nome)}</span>
            <span class="admin-lista-texto"><b>${escaparHtml(c.nome || c.email)}</b><small>${escaparHtml(c.email)}</small></span>
            <span class="admin-numero-pequeno">${plural(c.pedidos, 'pedido', 'pedidos')}</span>
          </a></li>`).join('')}</ul>` : vazio('Nenhum cliente ainda.')}
      </section>
    </div>`
}

// ---------- Pedidos ----------
const filtraPedido = (filtro) => (p) => filtro === 'todos' ? true : filtro === 'abertos' ? ABERTOS.includes(p.status) : p.status === filtro

function secaoPedidos() {
  const buscados = estado.pedidos.filter((p) => combina(p.numero, p.cliente_nome, p.cliente_telefone, ...p.pedido_itens.map((i) => i.produto_nome)))
  const visiveis = buscados.filter(filtraPedido(estado.filtroPedidos))
  conteudo.innerHTML = chips(FILTROS_PEDIDO, estado.filtroPedidos, (f) => buscados.filter(filtraPedido(f)).length, 'filtro-pedido') + (visiveis.length ? `
    <div class="admin-tabela-caixa"><table class="admin-tabela">
      <thead><tr><th>Pedido</th><th>Cliente</th><th>Itens</th><th>Entrega</th><th class="direita">Total</th><th>Status</th><th><span class="so-leitor">Ações</span></th></tr></thead>
      <tbody>${visiveis.map((p) => `
        <tr>
          <td data-rotulo="Pedido" class="admin-curta"><b>nº ${p.numero}</b><small>${dataTabela(p.criado_em)}</small></td>
          <td data-rotulo="Cliente" class="admin-curta"><b>${escaparHtml(p.cliente_nome)}</b><small>${escaparHtml(p.cliente_telefone)}${p.cliente_id ? '' : ' · sem conta'}</small></td>
          <td data-rotulo="Itens">${escaparHtml(p.pedido_itens.map((i) => `${i.quantidade}x ${i.produto_nome}`).join(', '))}${p.pedido_itens.some((i) => i.arquivo) ? `<small>${icone('file-text', 'icone icone-p')} com arquivo</small>` : ''}</td>
          <td data-rotulo="Entrega"><span class="admin-entrega">${p.entrega === 'entrega' ? `${icone('truck', 'icone icone-p')}Entrega` : `${icone('store', 'icone icone-p')}Retirada`}</span></td>
          <td data-rotulo="Total" class="direita"><b>${dinheiro(p.subtotal)}</b></td>
          <td data-rotulo="Status">${seletorStatus('pedido', p, STATUS_PEDIDO)}</td>
          <td class="admin-acoes">
            <button type="button" class="btn btn-claro" data-abrir-pedido="${escaparHtml(p.id)}">Detalhes</button>
            ${botaoWhatsApp(p.cliente_telefone, mensagemPedido(p))}
          </td>
        </tr>`).join('')}
      </tbody></table></div>` : vazio(estado.busca ? 'Nenhum pedido encontrado para essa busca.' : 'Nenhum pedido aqui.'))
}

function detalhePedido(p) {
  const cliente = clientePorId(p.cliente_id)
  dialogo.innerHTML = `
    <div class="dialogo-topo">
      <div><h2 id="tituloDialogoAdmin">Pedido nº ${p.numero}</h2><p>${dataHora(p.criado_em)} · ${etiqueta(p.status, STATUS_PEDIDO)}</p></div>
      <button type="button" class="btn-fechar" data-fechar aria-label="Fechar">${icone('x')}</button>
    </div>
    <div class="dialogo-corpo">
      <div class="admin-detalhe-grade">
        <div><small>Cliente</small><b>${escaparHtml(p.cliente_nome)}</b><span>${escaparHtml(p.cliente_telefone)}</span>
          <span>${cliente ? escaparHtml(cliente.email) : 'Pedido feito sem conta'}</span></div>
        <div><small>${p.entrega === 'entrega' ? 'Entrega' : 'Retirada'}</small>
          <b>${p.entrega === 'entrega' ? 'Entregar no endereço' : 'Retira na Mania'}</b>
          <span>${p.entrega === 'entrega' ? escaparHtml(p.endereco) : 'Combinar o horário pelo WhatsApp'}</span></div>
      </div>
      <h3>Itens</h3>
      <ul class="admin-itens">${p.pedido_itens.map((i) => `
        <li><span><b>${i.quantidade}x ${escaparHtml(i.produto_nome)}</b>
          <small>${escaparHtml(i.tamanho)} • ${escaparHtml(i.acabamento)} • ${escaparHtml(i.arte)}</small>
          ${i.arquivo ? `<small class="admin-arquivo">${icone('file-text', 'icone icone-p')}${escaparHtml(i.arquivo)}</small>` : ''}
          ${Number(i.taxa_arte) ? `<small>Taxa da plataforma: ${dinheiro(i.taxa_arte)}</small>` : ''}</span>
          <b>${dinheiro(i.preco_unitario * i.quantidade + Number(i.taxa_arte || 0))}</b></li>`).join('')}
      </ul>
      ${p.observacoes ? `<h3>Observações do cliente</h3><p class="admin-observacao">${escaparHtml(p.observacoes)}</p>` : ''}
      <div class="admin-total"><span>Total pelo site</span><b>${dinheiro(p.subtotal)}</b></div>
    </div>
    <div class="dialogo-rodape admin-dialogo-rodape">
      ${seletorStatus('pedido', p, STATUS_PEDIDO)}
      ${botaoWhatsApp(p.cliente_telefone, mensagemPedido(p), 'Chamar cliente')}
    </div>`
  estado.aberto = { tipo: 'pedido', id: p.id }
  if (!dialogo.open) dialogo.showModal()
}

// ---------- Orçamentos ----------
const filtraOrcamento = (filtro) => (o) => filtro === 'todos' || o.status === filtro

function secaoOrcamentos() {
  const buscados = estado.orcamentos.filter((o) => combina(o.numero, o.nome, o.servico, clientePorId(o.cliente_id)?.telefone))
  const visiveis = buscados.filter(filtraOrcamento(estado.filtroOrcamentos))
  conteudo.innerHTML = chips(FILTROS_ORCAMENTO, estado.filtroOrcamentos, (f) => buscados.filter(filtraOrcamento(f)).length, 'filtro-orcamento') + (visiveis.length ? `
    <div class="admin-tabela-caixa"><table class="admin-tabela">
      <thead><tr><th>Orçamento</th><th>Cliente</th><th>Serviço</th><th>Medidas</th><th>Status</th><th><span class="so-leitor">Ações</span></th></tr></thead>
      <tbody>${visiveis.map((o) => {
        const cliente = clientePorId(o.cliente_id)
        return `
        <tr>
          <td data-rotulo="Orçamento" class="admin-curta"><b>nº ${o.numero}</b><small>${dataTabela(o.criado_em)}</small></td>
          <td data-rotulo="Cliente" class="admin-curta"><b>${escaparHtml(o.nome)}</b><small>${cliente ? escaparHtml(formatarTelefone(cliente.telefone)) : 'sem conta'}</small></td>
          <td data-rotulo="Serviço">${escaparHtml(o.servico)}</td>
          <td data-rotulo="Medidas">${escaparHtml(o.medidas || '—')}</td>
          <td data-rotulo="Status">${seletorStatus('orcamento', o, STATUS_ORCAMENTO)}</td>
          <td class="admin-acoes">
            <button type="button" class="btn btn-claro" data-abrir-orcamento="${escaparHtml(o.id)}">Detalhes</button>
            ${cliente ? botaoWhatsApp(formatarTelefone(cliente.telefone), mensagemOrcamento(o)) : ''}
          </td>
        </tr>`
      }).join('')}
      </tbody></table></div>` : vazio(estado.busca ? 'Nenhum orçamento encontrado para essa busca.' : 'Nenhum orçamento aqui.'))
}

function detalheOrcamento(o) {
  const cliente = clientePorId(o.cliente_id)
  dialogo.innerHTML = `
    <div class="dialogo-topo">
      <div><h2 id="tituloDialogoAdmin">Orçamento nº ${o.numero}</h2><p>${dataHora(o.criado_em)} · ${etiqueta(o.status, STATUS_ORCAMENTO)}</p></div>
      <button type="button" class="btn-fechar" data-fechar aria-label="Fechar">${icone('x')}</button>
    </div>
    <div class="dialogo-corpo">
      <div class="admin-detalhe-grade">
        <div><small>Cliente</small><b>${escaparHtml(o.nome)}</b>
          <span>${cliente ? `${escaparHtml(formatarTelefone(cliente.telefone))} · ${escaparHtml(cliente.email)}` : 'Enviado sem conta: o contato chegou pelo WhatsApp.'}</span></div>
        <div><small>Serviço</small><b>${escaparHtml(o.servico)}</b><span>${o.medidas ? `Medidas: ${escaparHtml(o.medidas)}` : 'Medidas não informadas'}</span></div>
      </div>
      <h3>O que o cliente precisa</h3>
      <p class="admin-observacao">${escaparHtml(o.detalhes)}</p>
      ${o.arquivo ? `<p class="admin-arquivo">${icone('file-text', 'icone icone-p')}${escaparHtml(o.arquivo)}</p>` : ''}
    </div>
    <div class="dialogo-rodape admin-dialogo-rodape">
      ${seletorStatus('orcamento', o, STATUS_ORCAMENTO)}
      ${cliente ? botaoWhatsApp(formatarTelefone(cliente.telefone), mensagemOrcamento(o), 'Chamar cliente') : ''}
    </div>`
  estado.aberto = { tipo: 'orcamento', id: o.id }
  if (!dialogo.open) dialogo.showModal()
}

// ---------- Clientes ----------
function secaoClientes() {
  const visiveis = estado.clientes.filter((c) => combina(c.nome, c.email, c.telefone, c.cpf))
  const equipe = estado.clientes.filter((c) => c.papel !== 'cliente').length
  conteudo.innerHTML = `
    <p class="admin-resumo">${plural(estado.clientes.length - equipe, 'cliente', 'clientes')} · ${equipe} da equipe</p>` + (visiveis.length ? `
    <div class="admin-tabela-caixa"><table class="admin-tabela">
      <thead><tr><th>Nome</th><th>Contato</th><th>CPF</th><th>Papel</th><th class="direita">Pedidos</th><th>Desde</th></tr></thead>
      <tbody>${visiveis.map((c) => `
        <tr>
          <td data-rotulo="Nome"><span class="admin-pessoa"><span class="admin-avatar">${inicial(c.nome)}</span><b>${escaparHtml(c.nome || '—')}</b></span>${c.ativo === false ? '<small>conta inativa</small>' : ''}</td>
          <td data-rotulo="Contato">${escaparHtml(c.email)}<small>${escaparHtml(formatarTelefone(c.telefone) || 'sem telefone')}</small></td>
          <td data-rotulo="CPF">${c.cpf ? escaparHtml(formatarCpf(c.cpf)) : '—'}</td>
          <td data-rotulo="Papel"><span class="admin-papel papel-${escaparHtml(c.papel)}">${escaparHtml(NOME_PAPEL[c.papel] ?? c.papel)}</span></td>
          <td data-rotulo="Pedidos" class="direita">${c.pedidos}</td>
          <td data-rotulo="Desde">${c.criado_em ? dataCurta(c.criado_em) : '—'}</td>
        </tr>`).join('')}
      </tbody></table></div>
    <p class="admin-resumo">Os papéis da equipe são definidos pela Mania no banco de dados.</p>` : vazio('Ninguém encontrado para essa busca.'))
}

// ---------- Navegação ----------
const PAGINAS = { inicio: secaoInicio, pedidos: secaoPedidos, orcamentos: secaoOrcamentos, clientes: secaoClientes }
const secaoAtual = () => (location.hash.slice(1) in PAGINAS ? location.hash.slice(1) : 'inicio')
const desenhar = () => PAGINAS[secaoAtual()]()

function mostrarSecao() {
  const secao = secaoAtual()
  document.title = `${SECOES[secao]} | Painel da equipe | Mania Adesivos`
  porId('tituloAdmin').textContent = SECOES[secao]
  porId('caixaBusca').classList.toggle('oculto', secao === 'inicio')
  document.querySelectorAll('[data-secao]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.secao === secao))
  abrirMenu(false)
  desenhar()
  window.scrollTo(0, 0)
}

function abrirMenu(abrir) {
  porId('menuAdmin').classList.toggle('aberto', abrir)
  porId('fundoMenuAdmin').hidden = !abrir
  porId('botaoMenuAdmin').setAttribute('aria-expanded', String(abrir))
}

function abrirRegistro(tipo, id) {
  const registro = (tipo === 'pedido' ? estado.pedidos : estado.orcamentos).find((r) => r.id === id)
  if (registro) (tipo === 'pedido' ? detalhePedido : detalheOrcamento)(registro)
}

function ligarEventos() {
  porId('botaoMenuAdmin').addEventListener('click', () => abrirMenu(!porId('menuAdmin').classList.contains('aberto')))
  porId('fundoMenuAdmin').addEventListener('click', () => abrirMenu(false))
  porId('sairConta').addEventListener('click', async () => { await sair(); location.replace(BASE) })
  porId('buscaAdmin').addEventListener('input', (e) => { estado.busca = e.target.value; desenhar() })
  window.addEventListener('hashchange', mostrarSecao)
  aoMudarSessao((sessao, evento) => { if (evento === 'SIGNED_OUT') location.replace(BASE) })

  // A página e a janela de detalhes usam os mesmos botões e seletores.
  for (const area of [conteudo, dialogo]) {
    area.addEventListener('click', (e) => {
      const alvo = e.target.closest('[data-abrir-pedido], [data-abrir-orcamento], [data-filtro-pedido], [data-filtro-orcamento], [data-fechar]')
      if (!alvo) return
      if (alvo.dataset.abrirPedido) abrirRegistro('pedido', alvo.dataset.abrirPedido)
      else if (alvo.dataset.abrirOrcamento) abrirRegistro('orcamento', alvo.dataset.abrirOrcamento)
      else if (alvo.dataset.filtroPedido) { estado.filtroPedidos = alvo.dataset.filtroPedido; desenhar() }
      else if (alvo.dataset.filtroOrcamento) { estado.filtroOrcamentos = alvo.dataset.filtroOrcamento; desenhar() }
      else dialogo.close()
    })
    area.addEventListener('change', async (e) => {
      const seletor = e.target.closest('[data-status]')
      if (!seletor) return
      seletor.disabled = true
      try {
        await alterarStatus(seletor.dataset.status, seletor.dataset.id, seletor.value)
        await carregar()
        desenhar()
        if (dialogo.open && estado.aberto) abrirRegistro(estado.aberto.tipo, estado.aberto.id)
        mostrarAviso('Status atualizado')
      } catch (erro) {
        mostrarAviso(erro.message)
        seletor.disabled = false
      }
    })
  }
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close() })
  dialogo.addEventListener('close', () => { estado.aberto = null })
}

const irParaLogin = () => location.replace(`${BASE}entrar/?voltar=${encodeURIComponent(location.pathname + location.hash)}`)

async function iniciar() {
  inserirIcones()
  if (!loginDisponivel) return location.replace(`${BASE}entrar/`)
  if (!(await sessaoAtual())) return irParaLogin()
  perfil = await meuPerfil().catch(() => null)
  if (!perfil) return irParaLogin()
  porId('dataHoje').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  if (!ehEquipe(perfil)) {
    document.body.classList.add('admin-restrito')
    porId('tituloAdmin').textContent = 'Acesso restrito'
    conteudo.innerHTML = `<div class="estado-vazio">Esta área é só para a equipe da Mania.<br><br><a class="btn" href="${BASE}conta/">Ir para Minha conta</a></div>`
    return
  }
  porId('quemSou').innerHTML = `<span class="admin-avatar">${inicial(perfil.nome)}</span>
    <span><b>${escaparHtml(perfil.nome)}</b><small>${escaparHtml(NOME_PAPEL[perfil.papel])}</small></span>`
  porId('seloDemo').classList.toggle('oculto', !modoDemo)
  ligarEventos()
  try {
    await carregar()
    mostrarSecao()
  } catch {
    conteudo.innerHTML = '<div class="estado-erro">Não foi possível carregar o painel agora. Atualize a página para tentar de novo.</div>'
  }
}

iniciar()
