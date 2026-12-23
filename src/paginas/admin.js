// Página /admin/: painel da equipe. Seções pela âncora: #inicio, #fila, #pedidos, #orcamentos,
// #encaminhamento, #equipe, #depoimentos, #clientes.
// Só abre para papéis da equipe; o banco confere de novo em cada consulta e ação (políticas e funções do SQL).
// Cada funcionário com ficha cai na "Minha fila"; o administrador cai na visão geral e modera os depoimentos.
import '@fontsource-variable/inter'
import '@fontsource-variable/saira/wght-italic.css'
import '../estilos/tokens.css'
import '../estilos/base.css'
import '../estilos/dialogos.css'
import '../estilos/acesso.css' // campos com ícone e força da senha (janela de acesso da equipe)
import '../estilos/admin.css'
import '../componentes/pagina-pronta.js'

import { porId, escaparHtml } from '../utils/html.js'
import { dinheiro, plural } from '../utils/formato.js'
import { inserirIcones, icone } from '../componentes/icones.js'
import { mostrarAviso } from '../componentes/aviso.js'
import { linkWhatsApp } from '../servicos/whatsapp.js'
import { lerConfiguracoes, definirConfiguracao } from '../servicos/configuracoes.js'
import { htmlSecaoOrcamento, htmlEditorServico, ligarEditorServico } from './admin-orcamento.js'
import { htmlSecaoProdutos, htmlEditorProduto, ligarEditorProduto } from './admin-produtos.js'
import { htmlAcessoFicha, abrirAcesso } from './admin-acessos.js'
import { acessosEquipe, registroAcessos } from '../servicos/acesso-equipe.js'
import { carregarCatalogo } from '../servicos/catalogo.js'
import { naoLidas } from '../servicos/mensagens.js'
import { abrirChat } from '../componentes/chat.js'
import { urlPublica } from '../utils/caminhos.js'
import { estaAberto } from '../servicos/horario.js'
import { carregarEquipe, STATUS_DEPOIMENTO } from '../servicos/equipe.js'
import { sessaoAtual, aoMudarSessao, sair, loginDisponivel } from '../servicos/autenticacao.js'
import { meuPerfil, STATUS_PEDIDO, STATUS_ORCAMENTO } from '../servicos/conta.js'
import {
  todosPedidos, todosOrcamentos, todosClientes, alterarStatus, ehEquipe, ehAdmin, NOME_PAPEL,
  meuFuncionario, encaminhar, definirResponsavelArea, todosDepoimentos, moderarDepoimento, salvarServicoOrcamento, salvarProdutoEditor,
} from '../servicos/admin.js'
import { telefoneParaBanco, formatarTelefone, formatarCpf, apenasDigitos } from '../servicos/validacao.js'

const BASE = import.meta.env.BASE_URL
const conteudo = porId('conteudoAdmin')
const dialogo = porId('dialogoAdmin')
const SECOES = {
  inicio: 'Visão geral', fila: 'Minha fila', pedidos: 'Pedidos', orcamentos: 'Orçamentos',
  encaminhamento: 'Encaminhamento', equipe: 'Equipe', depoimentos: 'Depoimentos', orcamento: 'Formulário de orçamento', produtos: 'Produtos do editor', clientes: 'Clientes',
}
const ABERTOS = ['novo', 'em_atendimento', 'em_producao', 'pronto']
const FILTROS_PEDIDO = { abertos: 'Em aberto', novo: 'Recebidos', em_producao: 'Em produção', pronto: 'Prontos', entregue: 'Entregues', cancelado: 'Cancelados', todos: 'Todos' }
const FILTROS_ORCAMENTO = { todos: 'Todos', novo: 'A responder', respondido: 'Respondidos', aprovado: 'Aprovados', recusado: 'Recusados' }
const FILTROS_DEPOIMENTO = { pendente: 'Em análise', aprovado: 'Aprovados', recusado: 'Recusados', todos: 'Todos' }
const ORCAMENTO_ABERTO = ['novo', 'respondido']

const estado = {
  pedidos: [], orcamentos: [], clientes: [], funcionarios: [], areas: [], depoimentos: [], configuracoes: {},
  filtroPedidos: 'abertos', filtroOrcamentos: 'todos', filtroDepoimentos: 'pendente', filtroResponsavel: 'todos',
  busca: '', aberto: null,
  eu: null, // ficha de funcionário de quem está logado
  admin: false,
}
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

// ---------- Equipe ----------
const funcionario = (id) => estado.funcionarios.find((f) => f.id === id)
const nomeResponsavel = (id) => funcionario(id)?.nome ?? 'Sem responsável'
const avatar = (f, classe = '') => f?.foto
  ? `<img class="admin-avatar admin-avatar-foto ${classe}" src="${urlPublica(f.foto)}" alt="" width="72" height="72" loading="lazy">`
  : `<span class="admin-avatar ${classe}">${inicial(f?.nome)}</span>`
const opcoesPessoas = (atual) => `<option value="">Sem responsável</option>${estado.funcionarios.map((f) =>
  `<option value="${escaparHtml(f.id)}" ${f.id === atual ? 'selected' : ''}>${escaparHtml(f.nome)}</option>`).join('')}`

const seletorResponsavel = (tipo, registro) => `
  <label class="seletor-responsavel ${registro.responsavel ? '' : 'sem-responsavel'}"><span class="so-leitor">Responsável pelo ${tipo === 'pedido' ? 'pedido' : 'orçamento'} nº ${registro.numero}</span>
    ${icone('shuffle', 'icone icone-p')}<select data-encaminhar="${tipo}" data-id="${escaparHtml(registro.id)}">${opcoesPessoas(registro.responsavel)}</select></label>`

/** Marca o que chegou com a gráfica fechada (a equipe atende na abertura seguinte). */
const foraDoHorario = (registro) => (estaAberto(new Date(registro.criado_em)) ? '' : `<span class="admin-fora" title="Chegou com a gráfica fechada">${icone('moon', 'icone icone-p')}Fora do horário</span>`)

const doResponsavel = (r) => estado.filtroResponsavel === 'todos' || (r.responsavel ?? 'sem') === estado.filtroResponsavel
const filtroPessoa = () => `
  <label class="admin-filtro-pessoa">${icone('users', 'icone icone-p')}<span class="so-leitor">Responsável</span>
    <select data-filtro-responsavel>
      <option value="todos">Toda a equipe</option>
      ${estado.funcionarios.map((f) => `<option value="${escaparHtml(f.id)}" ${estado.filtroResponsavel === f.id ? 'selected' : ''}>${escaparHtml(f.nome)}</option>`).join('')}
      <option value="sem" ${estado.filtroResponsavel === 'sem' ? 'selected' : ''}>Sem responsável</option>
    </select></label>`

const estrelas = (nota) => `<span class="estrelas" role="img" aria-label="Nota ${nota} de 5">${'★'.repeat(nota)}<span>${'★'.repeat(5 - nota)}</span></span>`

/** Números de um funcionário para o perfil e a fila. */
function numerosDe(id) {
  const mes = new Date().toISOString().slice(0, 7)
  const pedidos = estado.pedidos.filter((p) => p.responsavel === id)
  const orcamentos = estado.orcamentos.filter((o) => o.responsavel === id)
  const notas = estado.depoimentos.filter((d) => d.status === 'aprovado' && d.funcionario === id).map((d) => d.nota)
  return {
    abertos: pedidos.filter((p) => ABERTOS.includes(p.status)).length,
    producao: pedidos.filter((p) => p.status === 'em_producao').length,
    orcamentos: orcamentos.filter((o) => o.status === 'novo').length,
    entregues: pedidos.filter((p) => p.status === 'entregue' && p.criado_em.startsWith(mes)).length,
    nota: notas.length ? (notas.reduce((s, n) => s + n, 0) / notas.length).toFixed(1).replace('.', ',') : null,
    avaliacoes: notas.length,
  }
}

/** O que pede atenção da equipe: mensagem do cliente sem ler e observação no pedido. */
function alertasDoRegistro(tipo, r) {
  const novas = estado.mensagensNovas?.[`${tipo}:${r.id}`] ?? 0
  return [
    novas && `<span class="admin-alerta">${icone('message-circle', 'icone icone-p')}${plural(novas, 'mensagem nova', 'mensagens novas')}</span>`,
    tipo === 'pedido' && r.observacoes && `<span class="admin-alerta alerta-obs">${icone('circle-alert', 'icone icone-p')}Tem observação</span>`,
  ].filter(Boolean).join('')
}

/** Cartão de pedido ou orçamento para os funis. */
function cartaoRegistro(tipo, r, { comEncaminhar = false } = {}) {
  const pedido = tipo === 'pedido'
  const alertas = alertasDoRegistro(tipo, r)
  return `
    <div class="admin-cartao-pedido ${pedido ? '' : 'cartao-orcamento'}${alertas ? ' pede-atencao' : ''}">
      ${alertas ? `<div class="admin-alertas">${alertas}</div>` : ''}
      <button type="button" class="admin-cartao-abrir" data-abrir-${pedido ? 'pedido' : 'orcamento'}="${escaparHtml(r.id)}">
        <em class="admin-tipo">${pedido ? 'Pedido' : 'Orçamento'} nº ${r.numero}${foraDoHorario(r)}</em>
        <b>${escaparHtml(pedido ? r.cliente_nome : r.nome)}</b>
        <small>${escaparHtml(pedido ? r.pedido_itens.map((i) => i.produto_nome).join(', ') : r.servico)}</small>
        <span>${dataCurta(r.criado_em)} · ${pedido ? (r.entrega === 'entrega' ? 'Entrega' : 'Retirada') : escaparHtml(STATUS_ORCAMENTO[r.status])}${pedido ? `<b>${dinheiro(r.subtotal)}</b>` : ''}</span>
      </button>
      ${comEncaminhar ? seletorResponsavel(tipo, r) : ''}
    </div>`
}

/** Colunas de cartões: [{ titulo, classe, itens: [[tipo, registro]], cabeca? }]. */
const funil = (colunas, opcoes) => `
  <div class="admin-fluxo" style="--colunas:${colunas.length}">${colunas.map((c) => `
    <div class="admin-coluna ${c.classe ?? ''}">
      <h3>${c.cabeca ?? ''}<span class="admin-coluna-nome">${escaparHtml(c.titulo)}</span><span>${c.itens.length}</span></h3>
      ${c.itens.map(([tipo, r]) => cartaoRegistro(tipo, r, opcoes)).join('') || '<p class="admin-coluna-vazia">Nada aqui</p>'}
    </div>`).join('')}
  </div>`

/** Ficha de um funcionário: foto, cargo, serviços e números. */
function fichaFuncionario(f, { acoes = true } = {}) {
  const n = numerosDe(f.id)
  const servicos = estado.areas.filter((a) => a.responsavel === f.id)
  return `
    <article class="admin-ficha">
      <div class="admin-ficha-topo">
        ${avatar(f, 'admin-avatar-g')}
        <div><h3>${escaparHtml(f.nome)}</h3><span>${escaparHtml(f.cargo)}</span>
          ${n.nota ? `<small>${estrelas(Math.round(Number(n.nota.replace(',', '.'))))} ${n.nota} · ${plural(n.avaliacoes, 'avaliação', 'avaliações')}</small>` : '<small>Sem avaliações aprovadas ainda</small>'}</div>
      </div>
      ${f.apresentacao ? `<p>${escaparHtml(f.apresentacao)}</p>` : ''}
      <dl class="admin-ficha-numeros">
        <div><dt>Em aberto</dt><dd>${n.abertos}</dd></div>
        <div><dt>Em produção</dt><dd>${n.producao}</dd></div>
        <div><dt>Orçamentos</dt><dd>${n.orcamentos}</dd></div>
        <div><dt>Entregues no mês</dt><dd>${n.entregues}</dd></div>
      </dl>
      <div class="admin-ficha-servicos"><small>Cuida de</small>
        ${servicos.length ? `<ul>${servicos.map((a) => `<li>${escaparHtml(a.nome)}</li>`).join('')}</ul>` : '<p>Nenhum serviço encaminhado.</p>'}</div>
      ${acoes && estado.admin ? htmlAcessoFicha(f, estado.acessos.find((a) => a.funcionario_id === f.id), estado.registroAcessos, nomeDaConta) : ''}
      ${acoes ? `<div class="admin-ficha-acoes">
        <button type="button" class="btn btn-claro" data-ver-pessoa="${escaparHtml(f.id)}" data-destino="pedidos">Pedidos</button>
        <button type="button" class="btn btn-claro" data-ver-pessoa="${escaparHtml(f.id)}" data-destino="orcamentos">Orçamentos</button>
      </div>` : ''}
    </article>`
}

/** Nome de quem fez algo no histórico de acessos (perfil da equipe). */
const nomeDaConta = (perfilId) => (perfilId === perfil?.id ? 'Você' : estado.clientes.find((c) => c.id === perfilId)?.nome ?? 'Administrador')

function chips(filtros, atual, contar, nome) {
  return `<div class="admin-filtros" role="group" aria-label="Filtrar">${Object.entries(filtros).map(([valor, rotulo]) =>
    `<button type="button" class="chip" data-${nome}="${valor}" aria-pressed="${valor === atual}">${rotulo}<span>${contar(valor)}</span></button>`).join('')}</div>`
}

// ---------- Dados ----------
async function carregar() {
  const [pedidos, orcamentos, clientes, equipe, depoimentos, configuracoes, mensagensNovas] = await Promise.all([
    todosPedidos(), todosOrcamentos(), todosClientes(), carregarEquipe(), todosDepoimentos(), lerConfiguracoes(),
    naoLidas({ daEquipe: false }).catch(() => ({})),
  ])
  // Acessos da equipe: só o administrador consulta (o banco recusa os outros).
  const [acessos, registros] = estado.admin
    ? await Promise.all([acessosEquipe().catch(() => []), registroAcessos().catch(() => [])])
    : [[], []]
  Object.assign(estado, { acessos, registroAcessos: registros })
  Object.assign(estado, { pedidos, orcamentos, clientes, depoimentos, configuracoes, mensagensNovas, funcionarios: equipe.funcionarios, areas: equipe.areas })
  const meus = (lista) => lista.filter((x) => x.responsavel === estado.eu && x.status === 'novo').length
  const contadores = {
    contadorPedidos: pedidos.filter((x) => x.status === 'novo').length,
    contadorOrcamentos: orcamentos.filter((x) => x.status === 'novo').length,
    contadorFila: estado.eu ? meus(pedidos) + meus(orcamentos) : 0,
    contadorEncaminhamento: pedidos.filter((p) => ABERTOS.includes(p.status) && !p.responsavel).length
      + orcamentos.filter((o) => ORCAMENTO_ABERTO.includes(o.status) && !o.responsavel).length,
    contadorDepoimentos: estado.admin ? depoimentos.filter((d) => d.status === 'pendente').length : 0,
  }
  for (const [id, total] of Object.entries(contadores)) {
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
  const semDono = Number(porId('contadorEncaminhamento').textContent) || 0
  const pendentes = estado.depoimentos.filter((d) => d.status === 'pendente').length
  conteudo.innerHTML = `
    ${semDono ? `<a class="admin-alerta" href="#encaminhamento">${icone('shuffle')}<span><b>${plural(semDono, 'item sem responsável', 'itens sem responsável')}</b>Encaminhe para alguém da equipe.</span>${icone('chevron-right')}</a>` : ''}
    ${estado.admin && pendentes ? `<a class="admin-alerta admin-alerta-azul" href="#depoimentos">${icone('message-square-quote')}<span><b>${plural(pendentes, 'depoimento para aprovar', 'depoimentos para aprovar')}</b>Só aparecem no site depois da sua aprovação.</span>${icone('chevron-right')}</a>` : ''}
    <section class="admin-kpis" aria-label="Resumo">${cartoes.map((c) => `
      <a class="admin-kpi kpi-${c.cor}" href="${c.href}">
        <span class="admin-kpi-icone">${icone(c.icone)}</span>
        <b>${c.numero}</b><span>${c.rotulo}</span><small>${c.nota}</small>
      </a>`).join('')}
    </section>

    <section class="admin-bloco">
      <div class="admin-bloco-topo"><h2>Fluxo de produção</h2><a class="btn-texto" href="#pedidos">Ver pedidos ${icone('chevron-right', 'icone icone-p')}</a></div>
      ${funil(ABERTOS.map((status) => ({
        titulo: STATUS_PEDIDO[status], classe: `coluna-${status}`,
        itens: pedidos.filter((p) => p.status === status).slice(0, 4).map((p) => ['pedido', p]),
      })))}
    </section>

    <section class="admin-bloco">
      <div class="admin-bloco-topo"><h2>Equipe agora</h2><a class="btn-texto" href="#equipe">Ver perfis ${icone('chevron-right', 'icone icone-p')}</a></div>
      <ul class="admin-equipe-agora">${estado.funcionarios.map((f) => {
        const n = numerosDe(f.id)
        return `<li><button type="button" data-ver-pessoa="${escaparHtml(f.id)}" data-destino="pedidos">${avatar(f)}
          <span class="admin-lista-texto"><b>${escaparHtml(f.nome)}</b><small>${escaparHtml(f.cargo)}</small></span>
          <span class="admin-numero-pequeno"><b>${n.abertos}</b> pedidos · <b>${n.orcamentos}</b> orçamentos</span></button></li>`
      }).join('')}</ul>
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
  const daPessoa = buscados.filter(doResponsavel)
  const visiveis = daPessoa.filter(filtraPedido(estado.filtroPedidos))
  const exibirPrecos = estado.configuracoes.exibir_precos !== false
  conteudo.innerHTML = (estado.admin ? `
    <label class="admin-opcao">
      <span class="admin-opcao-icone">${icone('shopping-cart')}</span>
      <span><b>Exibir preços no site</b><small>Desligado, a loja, o carrinho e o editor mostram "A combinar" e a equipe passa os valores pelo WhatsApp.</small></span>
      <input type="checkbox" role="switch" class="interruptor" data-configuracao="exibir_precos" ${exibirPrecos ? 'checked' : ''}>
    </label>` : '') + `<div class="admin-barra-filtros">${chips(FILTROS_PEDIDO, estado.filtroPedidos, (f) => daPessoa.filter(filtraPedido(f)).length, 'filtro-pedido')}${filtroPessoa()}</div>` + (visiveis.length ? `
    <div class="admin-tabela-caixa"><table class="admin-tabela">
      <thead><tr><th>Pedido</th><th>Cliente</th><th>Itens</th><th class="direita">Total</th><th>Responsável</th><th>Status</th><th><span class="so-leitor">Ações</span></th></tr></thead>
      <tbody>${visiveis.map((p) => `
        <tr>
          <td data-rotulo="Pedido" class="admin-curta"><b>nº ${p.numero}</b><small>${dataTabela(p.criado_em)}</small>${foraDoHorario(p)}<div class="admin-alertas">${alertasDoRegistro('pedido', p)}</div></td>
          <td data-rotulo="Cliente" class="admin-curta"><b>${escaparHtml(p.cliente_nome)}</b><small>${escaparHtml(p.cliente_telefone)}${p.cliente_id ? '' : ' · sem conta'}</small></td>
          <td data-rotulo="Itens">${escaparHtml(p.pedido_itens.map((i) => `${i.quantidade}x ${i.produto_nome}`).join(', '))}
            <small>${p.entrega === 'entrega' ? `${icone('truck', 'icone icone-p')}Entrega` : `${icone('store', 'icone icone-p')}Retirada`}${p.pedido_itens.some((i) => i.arquivo) ? ` · ${icone('file-text', 'icone icone-p')}com arquivo` : ''}</small></td>
          <td data-rotulo="Total" class="direita"><b>${dinheiro(p.subtotal)}</b></td>
          <td data-rotulo="Responsável">${seletorResponsavel('pedido', p)}</td>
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
      ${estaAberto(new Date(p.criado_em)) ? '' : `<p class="admin-nota-fora">${icone('moon', 'icone icone-p')}Chegou com a gráfica fechada: o cliente foi avisado de que a equipe responde na abertura seguinte.</p>`}
      <h3>Itens</h3>
      <ul class="admin-itens">${p.pedido_itens.map((i) => `
        <li><span><b>${i.quantidade}x ${escaparHtml(i.produto_nome)}</b>
          <small>${escaparHtml(i.tamanho)} • ${escaparHtml(i.acabamento)} • ${escaparHtml(i.arte)}</small>
          ${i.arquivo ? `<small class="admin-arquivo">${icone('file-text', 'icone icone-p')}${escaparHtml(i.arquivo)}</small>` : ''}
          ${Number(i.taxa_arte) ? `<small>Taxa da plataforma: ${dinheiro(i.taxa_arte)}</small>` : ''}</span>
          <b>${i.preco_unitario == null ? 'A combinar' : dinheiro(i.preco_unitario * i.quantidade + Number(i.taxa_arte || 0))}</b></li>`).join('')}
      </ul>
      ${p.observacoes ? `<h3>Observações do cliente</h3><p class="admin-observacao">${icone('circle-alert', 'icone icone-p')}<span>${escaparHtml(p.observacoes)}</span></p>` : ''}
      <div class="admin-total"><span>Total pelo site</span><b>${dinheiro(p.subtotal)}</b></div>
      ${secaoConversa(p)}
    </div>
    <div class="dialogo-rodape admin-dialogo-rodape">
      ${seletorResponsavel('pedido', p)}
      ${seletorStatus('pedido', p, STATUS_PEDIDO)}
      ${botaoWhatsApp(p.cliente_telefone, mensagemPedido(p), 'Chamar cliente')}
    </div>`
  estado.aberto = { tipo: 'pedido', id: p.id }
  ligarConversa('pedido', p)
  if (!dialogo.open) dialogo.showModal()
}

// ---------- Orçamentos ----------
const filtraOrcamento = (filtro) => (o) => filtro === 'todos' || o.status === filtro

function secaoOrcamentos() {
  const buscados = estado.orcamentos.filter((o) => combina(o.numero, o.nome, o.servico, clientePorId(o.cliente_id)?.telefone))
  const daPessoa = buscados.filter(doResponsavel)
  const visiveis = daPessoa.filter(filtraOrcamento(estado.filtroOrcamentos))
  conteudo.innerHTML = `<div class="admin-barra-filtros">${chips(FILTROS_ORCAMENTO, estado.filtroOrcamentos, (f) => daPessoa.filter(filtraOrcamento(f)).length, 'filtro-orcamento')}${filtroPessoa()}</div>` + (visiveis.length ? `
    <div class="admin-tabela-caixa"><table class="admin-tabela">
      <thead><tr><th>Orçamento</th><th>Cliente</th><th>Serviço</th><th>Responsável</th><th>Status</th><th><span class="so-leitor">Ações</span></th></tr></thead>
      <tbody>${visiveis.map((o) => {
        const cliente = clientePorId(o.cliente_id)
        return `
        <tr>
          <td data-rotulo="Orçamento" class="admin-curta"><b>nº ${o.numero}</b><small>${dataTabela(o.criado_em)}</small>${foraDoHorario(o)}<div class="admin-alertas">${alertasDoRegistro('orcamento', o)}</div></td>
          <td data-rotulo="Cliente" class="admin-curta"><b>${escaparHtml(o.nome)}</b><small>${cliente ? escaparHtml(formatarTelefone(cliente.telefone)) : 'sem conta'}</small></td>
          <td data-rotulo="Serviço">${escaparHtml(o.servico)}${o.medidas ? `<small>${escaparHtml(o.medidas)}</small>` : ''}</td>
          <td data-rotulo="Responsável">${seletorResponsavel('orcamento', o)}</td>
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
        <div><small>Serviço</small><b>${escaparHtml(o.servico)}</b><span>${o.medidas ? o.medidas.split('; ').map(escaparHtml).join('<br>') : 'Medidas não informadas'}</span></div>
      </div>
      ${estaAberto(new Date(o.criado_em)) ? '' : `<p class="admin-nota-fora">${icone('moon', 'icone icone-p')}Chegou com a gráfica fechada.</p>`}
      <h3>O que o cliente precisa</h3>
      <p class="admin-observacao">${escaparHtml(o.detalhes)}</p>
      ${o.arquivo ? `<p class="admin-arquivo">${icone('file-text', 'icone icone-p')}${escaparHtml(o.arquivo)}</p>` : ''}
      ${secaoConversa(o)}
    </div>
    <div class="dialogo-rodape admin-dialogo-rodape">
      ${seletorResponsavel('orcamento', o)}
      ${seletorStatus('orcamento', o, STATUS_ORCAMENTO)}
      ${cliente ? botaoWhatsApp(formatarTelefone(cliente.telefone), mensagemOrcamento(o), 'Chamar cliente') : ''}
    </div>`
  estado.aberto = { tipo: 'orcamento', id: o.id }
  ligarConversa('orcamento', o)
  if (!dialogo.open) dialogo.showModal()
}

// ---------- Conversa com o cliente (chat do pedido/orçamento) ----------
let pararConversa = () => {}
const secaoConversa = (r) => `<h3>Conversa com o cliente</h3>${r.cliente_id
  ? '<div data-conversa></div>'
  : `<p class="texto-suave texto-pequeno">${icone('info', 'icone icone-p')} Feito sem conta no site: fale com o cliente pelo WhatsApp.</p>`}`

function ligarConversa(tipo, r) {
  pararConversa()
  pararConversa = () => {}
  const alvo = dialogo.querySelector('[data-conversa]')
  if (!alvo) return
  pararConversa = abrirChat(alvo, {
    conversa: { tipo, id: r.id }, souEquipe: true,
    aoLer: () => { if (estado.mensagensNovas) delete estado.mensagensNovas[`${tipo}:${r.id}`] },
  })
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

// ---------- Minha fila (funcionário) ----------
function secaoFila() {
  const eu = funcionario(estado.eu)
  if (!eu) { conteudo.innerHTML = vazio('Sua conta ainda não está ligada a uma ficha da equipe. Fale com o administrador.'); return }
  const meusPedidos = estado.pedidos.filter((p) => p.responsavel === eu.id)
  const meusOrcamentos = estado.orcamentos.filter((o) => o.responsavel === eu.id)
  const n = numerosDe(eu.id)
  conteudo.innerHTML = `
    <section class="admin-boas-vindas">
      ${avatar(eu, 'admin-avatar-g')}
      <div><small>Seu painel</small><h2>Olá, ${escaparHtml(eu.nome)}!</h2><p>${escaparHtml(eu.cargo)} · ${plural(n.abertos + n.orcamentos, 'item esperando você', 'itens esperando você')}</p></div>
      <a class="btn btn-claro" href="#equipe">Meu perfil</a>
    </section>
    <section class="admin-kpis" aria-label="Seus números">
      <a class="admin-kpi kpi-azul" href="#orcamentos"><span class="admin-kpi-icone">${icone('clipboard-list')}</span><b>${n.orcamentos}</b><span>Orçamentos a responder</span><small>encaminhados para você</small></a>
      <a class="admin-kpi" href="#pedidos"><span class="admin-kpi-icone">${icone('package')}</span><b>${n.abertos}</b><span>Pedidos em aberto</span><small>do recebido ao pronto</small></a>
      <a class="admin-kpi kpi-amarelo" href="#pedidos"><span class="admin-kpi-icone">${icone('printer')}</span><b>${n.producao}</b><span>Em produção</span><small>na sua bancada</small></a>
      <a class="admin-kpi kpi-verde" href="#pedidos"><span class="admin-kpi-icone">${icone('circle-check')}</span><b>${n.entregues}</b><span>Entregues no mês</span><small>${n.nota ? `nota ${n.nota} dos clientes` : 'sem avaliações ainda'}</small></a>
    </section>
    <section class="admin-bloco">
      <div class="admin-bloco-topo"><h2>Seu funil</h2><span class="admin-resumo">Abra o cartão para mudar o status, ou passe para um colega.</span></div>
      ${funil([
        { titulo: 'Orçamentos a responder', classe: 'coluna-orcamento', itens: meusOrcamentos.filter((o) => o.status === 'novo').map((o) => ['orcamento', o]) },
        ...ABERTOS.map((status) => ({ titulo: STATUS_PEDIDO[status], classe: `coluna-${status}`, itens: meusPedidos.filter((p) => p.status === status).map((p) => ['pedido', p]) })),
      ], { comEncaminhar: true })}
    </section>`
}

// ---------- Encaminhamento (funil por pessoa) ----------
function secaoEncaminhamento() {
  const abertosDe = (id) => [
    ...estado.orcamentos.filter((o) => ORCAMENTO_ABERTO.includes(o.status) && (o.responsavel ?? null) === id).map((o) => ['orcamento', o]),
    ...estado.pedidos.filter((p) => ABERTOS.includes(p.status) && (p.responsavel ?? null) === id).map((p) => ['pedido', p]),
  ]
  const colunas = [
    { titulo: 'Sem responsável', classe: 'coluna-sem', cabeca: `<span class="admin-avatar admin-avatar-vazio">${icone('inbox', 'icone icone-p')}</span>`, itens: abertosDe(null) },
    ...estado.funcionarios.map((f) => ({ titulo: f.nome, classe: 'coluna-pessoa', cabeca: avatar(f), itens: abertosDe(f.id) })),
  ]
  const grupos = [['sob-medida', 'Serviços sob medida (orçamento)'], ['loja', 'Produtos da loja (pedido)']]
  conteudo.innerHTML = `
    <section class="admin-bloco">
      <div class="admin-bloco-topo"><h2>Funil por responsável</h2><span class="admin-resumo">Pedidos e orçamentos em aberto. Troque o nome no cartão para passar adiante.</span></div>
      ${funil(colunas, { comEncaminhar: true })}
    </section>
    <section class="admin-bloco">
      <div class="admin-bloco-topo"><h2>Quem cuida de cada serviço</h2></div>
      <p class="admin-resumo">Pedidos e orçamentos novos já chegam para essa pessoa. ${estado.admin ? 'Mudanças valem para os próximos que chegarem.' : 'Só o administrador muda esta lista.'}</p>
      <div class="admin-areas">${grupos.map(([grupo, titulo]) => `
        <div><h3>${titulo}</h3><ul>${estado.areas.filter((a) => a.grupo === grupo).map((a) => `
          <li><span>${escaparHtml(a.nome)}</span>${estado.admin
            ? `<label class="seletor-responsavel ${a.responsavel ? '' : 'sem-responsavel'}"><span class="so-leitor">Responsável por ${escaparHtml(a.nome)}</span><select data-area="${escaparHtml(a.id)}">${opcoesPessoas(a.responsavel)}</select></label>`
            : `<b>${escaparHtml(nomeResponsavel(a.responsavel))}</b>`}</li>`).join('')}</ul></div>`).join('')}
      </div>
    </section>`
}

// ---------- Equipe (perfis) ----------
function secaoEquipe() {
  conteudo.innerHTML = `
    <p class="admin-resumo">Os perfis também aparecem na página inicial do site, em "Nossa equipe".</p>
    <div class="admin-fichas">${estado.funcionarios.map((f) => fichaFuncionario(f)).join('') || vazio('Nenhum funcionário cadastrado.')}</div>`
}

// ---------- Depoimentos ----------
const filtraDepoimento = (filtro) => (d) => filtro === 'todos' || d.status === filtro

function secaoDepoimentos() {
  const buscados = estado.depoimentos.filter((d) => combina(d.nome, d.texto, nomeResponsavel(d.funcionario)))
  const visiveis = buscados.filter(filtraDepoimento(estado.filtroDepoimentos))
  const acoes = (d) => [
    d.status !== 'aprovado' && `<button type="button" class="btn" data-moderar="aprovado" data-id="${escaparHtml(d.id)}">${icone('check', 'icone icone-p')}Aprovar</button>`,
    d.status !== 'recusado' && `<button type="button" class="btn btn-claro" data-moderar="recusado" data-id="${escaparHtml(d.id)}">Recusar</button>`,
    d.status !== 'pendente' && `<button type="button" class="btn-texto" data-moderar="pendente" data-id="${escaparHtml(d.id)}">Voltar para análise</button>`,
  ].filter(Boolean).join('')
  const pedirGoogle = estado.configuracoes.pedir_avaliacao_google !== false
  conteudo.innerHTML = `
    <label class="admin-opcao">
      <span class="admin-opcao-icone">${icone('google-cor')}</span>
      <span><b>Convidar para avaliar no Google</b><small>Depois de finalizar o pedido, o cliente vê "Gostou? Avalie a Mania no Google". Não mostra a nota da loja.</small></span>
      <input type="checkbox" role="switch" class="interruptor" data-configuracao="pedir_avaliacao_google" ${pedirGoogle ? 'checked' : ''}>
    </label>` + chips(FILTROS_DEPOIMENTO, estado.filtroDepoimentos, (f) => buscados.filter(filtraDepoimento(f)).length, 'filtro-depoimento') + `
    <p class="admin-resumo">Depoimentos enviados pelo site. Só os aprovados aparecem na página inicial.</p>` + (visiveis.length ? `
    <div class="admin-depoimentos">${visiveis.map((d) => {
      const f = funcionario(d.funcionario)
      return `
      <article class="admin-depoimento depoimento-${escaparHtml(d.status)}">
        <header>${estrelas(d.nota)}${etiqueta(d.status, STATUS_DEPOIMENTO)}</header>
        <blockquote>${escaparHtml(d.texto)}</blockquote>
        ${d.fotoUrl ? `<a class="admin-depoimento-foto" href="${escaparHtml(d.fotoUrl)}" target="_blank" rel="noopener"><img src="${escaparHtml(d.fotoUrl)}" alt="Foto enviada por ${escaparHtml(d.nome)}" loading="lazy"></a>` : ''}
        <footer><b>${escaparHtml(d.nome)}</b><small>${dataHora(d.criado_em)}${f ? ` · atendido por ${escaparHtml(f.nome)}` : ''}</small></footer>
        ${estado.admin ? `<div class="admin-depoimento-acoes">${acoes(d)}</div>` : ''}
      </article>`
    }).join('')}</div>` : vazio(estado.filtroDepoimentos === 'pendente' ? 'Nenhum depoimento esperando aprovação.' : 'Nenhum depoimento aqui.'))
}

// ---------- Formulário de orçamento (só admin; editor em admin-orcamento.js) ----------
function secaoOrcamento() {
  conteudo.innerHTML = htmlSecaoOrcamento(estado.areas)
}

function editarServico(id) {
  const servico = estado.areas.find((a) => a.id === id && a.grupo === 'sob-medida') ?? null
  estado.aberto = null
  dialogo.innerHTML = htmlEditorServico(servico)
  ligarEditorServico(dialogo.querySelector('#formServicoOrcamento'), async (dados) => {
    await salvarServicoOrcamento(dados)
    dialogo.close()
    await carregar()
    desenhar()
    mostrarAviso(dados.id ? 'Serviço salvo: o formulário do site já mudou' : 'Serviço criado')
  })
  dialogo.showModal()
}

// ---------- Produtos do editor (só admin; editor em admin-produtos.js) ----------
let catalogo = null
async function secaoProdutos() {
  conteudo.innerHTML = '<p class="estado-carregando">Carregando produtos…</p>'
  catalogo ??= await carregarCatalogo()
  if (secaoAtual() === 'produtos') conteudo.innerHTML = htmlSecaoProdutos(catalogo.produtos, catalogo.categorias)
}

function editarProduto(id) {
  const produto = catalogo?.produtos.find((p) => p.id === id)
  if (!produto) return
  estado.aberto = null
  dialogo.innerHTML = htmlEditorProduto(produto)
  ligarEditorProduto(dialogo.querySelector('#formProdutoEditor'), produto, async (dados) => {
    await salvarProdutoEditor(dados)
    dialogo.close()
    catalogo = null
    await secaoProdutos()
    mostrarAviso('Produto salvo: o editor e a loja já mudaram')
  })
  dialogo.showModal()
}

// ---------- Navegação ----------
const PAGINAS = {
  inicio: secaoInicio, fila: secaoFila, pedidos: secaoPedidos, orcamentos: secaoOrcamentos,
  encaminhamento: secaoEncaminhamento, equipe: secaoEquipe, depoimentos: secaoDepoimentos, orcamento: secaoOrcamento, produtos: secaoProdutos, clientes: secaoClientes,
}
const SO_ADMIN = ['depoimentos', 'orcamento', 'produtos']
const permitida = (secao) => secao in PAGINAS && (secao !== 'fila' || estado.eu) && (!SO_ADMIN.includes(secao) || estado.admin)
const secaoAtual = () => {
  const pedida = location.hash.slice(1)
  return permitida(pedida) ? pedida : estado.eu ? 'fila' : 'inicio'
}
const desenhar = () => PAGINAS[secaoAtual()]()

function mostrarSecao() {
  const secao = secaoAtual()
  document.title = `${SECOES[secao]} | Painel da equipe | Mania Adesivos`
  porId('tituloAdmin').textContent = SECOES[secao]
  porId('caixaBusca').classList.toggle('oculto', !['pedidos', 'orcamentos', 'depoimentos', 'clientes'].includes(secao))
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

/** Executa uma ação, recarrega os dados e redesenha (mantendo a janela de detalhes aberta). */
async function salvar(controle, acao, mensagem) {
  controle.disabled = true
  try {
    await acao()
    await carregar()
    desenhar()
    if (dialogo.open && estado.aberto) abrirRegistro(estado.aberto.tipo, estado.aberto.id)
    mostrarAviso(mensagem)
  } catch (erro) {
    mostrarAviso(erro.message)
    controle.disabled = false
  }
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
      const alvo = e.target.closest('[data-abrir-pedido], [data-abrir-orcamento], [data-filtro-pedido], [data-filtro-orcamento], [data-filtro-depoimento], [data-ver-pessoa], [data-moderar], [data-editar-servico], [data-editar-produto], [data-acesso], [data-fechar]')
      if (!alvo) return
      if (alvo.dataset.acesso) {
        abrirAcesso(dialogo, {
          acao: alvo.dataset.acesso, funcionario: funcionario(alvo.dataset.funcionario),
          acesso: estado.acessos.find((a) => a.funcionario_id === alvo.dataset.funcionario),
          aoConcluir: async (mensagem) => { await carregar(); desenhar(); mostrarAviso(mensagem) },
        })
      } else if (alvo.dataset.editarServico !== undefined) editarServico(alvo.dataset.editarServico)
      else if (alvo.dataset.editarProduto) editarProduto(alvo.dataset.editarProduto)
      else if (alvo.dataset.abrirPedido) abrirRegistro('pedido', alvo.dataset.abrirPedido)
      else if (alvo.dataset.abrirOrcamento) abrirRegistro('orcamento', alvo.dataset.abrirOrcamento)
      else if (alvo.dataset.filtroPedido) { estado.filtroPedidos = alvo.dataset.filtroPedido; desenhar() }
      else if (alvo.dataset.filtroOrcamento) { estado.filtroOrcamentos = alvo.dataset.filtroOrcamento; desenhar() }
      else if (alvo.dataset.filtroDepoimento) { estado.filtroDepoimentos = alvo.dataset.filtroDepoimento; desenhar() }
      else if (alvo.dataset.verPessoa) {
        estado.filtroResponsavel = alvo.dataset.verPessoa
        Object.assign(estado, { filtroPedidos: 'abertos', filtroOrcamentos: 'todos' })
        location.hash = alvo.dataset.destino
      } else if (alvo.dataset.moderar) {
        salvar(alvo, () => moderarDepoimento(alvo.dataset.id, alvo.dataset.moderar),
          { aprovado: 'Depoimento aprovado: já aparece no site', recusado: 'Depoimento recusado', pendente: 'Depoimento voltou para análise' }[alvo.dataset.moderar])
      } else dialogo.close()
    })
    area.addEventListener('change', (e) => {
      const alvo = e.target.closest('[data-status], [data-encaminhar], [data-area], [data-filtro-responsavel], [data-configuracao]')
      if (!alvo) return
      if (alvo.dataset.configuracao) {
        const chave = alvo.dataset.configuracao
        const nome = { pedir_avaliacao_google: 'Convite para avaliar no Google', exibir_precos: 'Preços no site' }[chave]
        salvar(alvo, async () => { await definirConfiguracao(chave, alvo.checked); estado.configuracoes[chave] = alvo.checked },
          `${nome} ${alvo.checked ? 'ligado' : 'desligado'}`)
        return
      }
      if (alvo.dataset.filtroResponsavel !== undefined) { estado.filtroResponsavel = alvo.value; desenhar(); return }
      if (alvo.dataset.status) salvar(alvo, () => alterarStatus(alvo.dataset.status, alvo.dataset.id, alvo.value), 'Status atualizado')
      else if (alvo.dataset.encaminhar) {
        salvar(alvo, () => encaminhar(alvo.dataset.encaminhar, alvo.dataset.id, alvo.value),
          alvo.value ? `Encaminhado para ${nomeResponsavel(alvo.value)}` : 'Ficou sem responsável')
      } else salvar(alvo, () => definirResponsavelArea(alvo.dataset.area, alvo.value), 'Encaminhamento salvo')
    })
  }
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close() })
  dialogo.addEventListener('close', () => { estado.aberto = null; pararConversa(); pararConversa = () => {}; desenhar() })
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
  ligarEventos()
  try {
    estado.admin = ehAdmin(perfil)
    estado.eu = await meuFuncionario()
    await carregar()
    const eu = funcionario(estado.eu)
    porId('quemSou').innerHTML = `${eu ? avatar(eu) : `<span class="admin-avatar">${inicial(perfil.nome)}</span>`}
      <span><b>${escaparHtml(eu?.nome ?? perfil.nome)}</b><small>${escaparHtml(eu?.cargo ?? NOME_PAPEL[perfil.papel])}</small></span>`
    document.querySelector('[data-secao="fila"]').classList.toggle('oculto', !estado.eu)
    document.querySelector('[data-secao="depoimentos"]').classList.toggle('oculto', !estado.admin)
    document.querySelector('[data-secao="orcamento"]').classList.toggle('oculto', !estado.admin)
    document.querySelector('[data-secao="produtos"]').classList.toggle('oculto', !estado.admin)
    mostrarSecao()
  } catch {
    conteudo.innerHTML = '<div class="estado-erro">Não foi possível carregar o painel agora. Atualize a página para tentar de novo.</div>'
  }
}

iniciar()
