// Página /conta/: painel do cliente. Seções pela âncora: #inicio, #pedidos, #orcamentos, #artes,
// #favoritos, #enderecos, #dados. Sem login, manda para /entrar/ e volta para cá depois.
import '@fontsource-variable/inter'
import '@fontsource-variable/saira/wght-italic.css'
import '../estilos/tokens.css'
import '../estilos/base.css'
import '../estilos/dialogos.css'
import '../estilos/acesso.css'
import '../estilos/conta.css'
import '../componentes/pagina-pronta.js'

import { porId, escaparHtml } from '../utils/html.js'
import { urlPublica } from '../utils/caminhos.js'
import { dinheiro, plural } from '../utils/formato.js'
import { loja } from '../config/loja.js'
import { inserirIcones, icone } from '../componentes/icones.js'
import { mostrarAviso } from '../componentes/aviso.js'
import { campo, barraForcaSenha, prepararFormulario, validar, erroGeral, ocupado } from '../componentes/formulario.js'
import { linkWhatsApp } from '../servicos/whatsapp.js'
import { carregarCatalogo } from '../servicos/catalogo.js'
import { sessaoAtual, aoMudarSessao, sair, trocarSenha, cadastroCompleto, loginDisponivel } from '../servicos/autenticacao.js'
import {
  meuPerfil, atualizarPerfil, meusPedidos, meusOrcamentos, meusEnderecos, salvarEndereco, excluirEndereco,
  meusFavoritos, alternarFavorito, urlFoto, trocarFoto, removerFoto, STATUS_PEDIDO, STATUS_ORCAMENTO,
} from '../servicos/conta.js'
import { minhasArtes, excluirArte } from '../servicos/artes.js'
import { ehEquipe } from '../servicos/admin.js'
import { naoLidas } from '../servicos/mensagens.js'
import { carregarEquipe } from '../servicos/equipe.js'
import { responsavelPorCategoria, responsavelPorServico } from '../dados/equipe.js'
import { abrirChat } from '../componentes/chat.js'
import { criarSininho } from '../componentes/sininho.js'
import { TEMAS, temaEscolhido, definirTema } from '../componentes/tema.js'
import { fotoQuadrada } from '../utils/imagem.js'
import {
  nomeCompleto, telefoneParaBanco, formatarTelefone, formatarCpf, senhaValida, apenasDigitos,
} from '../servicos/validacao.js'

const BASE = import.meta.env.BASE_URL
const conteudo = porId('conteudoConta')
const SECOES = { inicio: 'Início', pedidos: 'Pedidos', orcamentos: 'Orçamentos', artes: 'Minhas artes', favoritos: 'Favoritos', enderecos: 'Endereços', dados: 'Meus dados', configuracoes: 'Configurações' }
let perfil = null
let catalogo = null

const data = (valor) => new Date(valor).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
const primeiroNome = (nome = '') => nome.trim().split(/\s+/)[0] || ''
const etiqueta = (status, rotulos) => `<span class="etiqueta etiqueta-${escaparHtml(status)}">${escaparHtml(rotulos[status] ?? status)}</span>`

function titulo(texto, acao = '') {
  return `<div class="titulo-conta"><div><span class="risco">Minha conta</span><h1>${escaparHtml(texto)}</h1></div>${acao}</div>`
}
const vazio = (texto, acao = '') => `<div class="estado-vazio">${texto}${acao ? `<br><br>${acao}` : ''}</div>`
const erroCarregar = () => '<div class="estado-erro">Não foi possível carregar agora. Atualize a página para tentar de novo.</div>'

async function obterCatalogo() {
  catalogo ??= await carregarCatalogo()
  return catalogo
}

// ---------- Início ----------
const ETAPAS_PEDIDO = ['novo', 'em_atendimento', 'em_producao', 'pronto', 'entregue']

/** Linha do tempo do pedido: o que já foi feito e em que etapa está. */
function progresso(p) {
  if (p.status === 'cancelado') return `<p class="pedido-cancelado">${icone('x', 'icone icone-p')}Pedido cancelado. Fale com a Mania se tiver dúvidas.</p>`
  const atual = ETAPAS_PEDIDO.indexOf(p.status)
  return `<ol class="progresso-pedido" aria-label="Andamento do pedido">${ETAPAS_PEDIDO.map((s, i) => `
    <li class="${i < atual ? 'feito' : i === atual ? 'atual' : ''}"${i === atual ? ' aria-current="step"' : ''}>
      <span>${i <= atual ? icone('check', 'icone icone-p') : i + 1}</span>${s === 'pronto' && p.entrega !== 'entrega' ? 'Pronto para retirar' : STATUS_PEDIDO[s]}</li>`).join('')}
  </ol>`
}

async function secaoInicio() {
  const [pedidos, orcamentos, favoritos, artes] = await Promise.all([meusPedidos(), meusOrcamentos(), meusFavoritos(), minhasArtes(), prepararCartoes()])
  const andamento = pedidos.find((p) => !['entregue', 'cancelado'].includes(p.status))
  const aviso = cadastroCompleto(perfil) ? '' : `
    <div class="aviso-conta">${icone('id-card')}<span>Complete seu cadastro para agilizar seus pedidos.</span>
      <a class="btn btn-claro" href="${BASE}entrar/?voltar=${encodeURIComponent(`${BASE}conta/`)}">Completar</a></div>`
  const numeros = [['pedidos', pedidos.length, 'pedido', 'pedidos'], ['orcamentos', orcamentos.length, 'orçamento', 'orçamentos'],
    ['artes', artes.length, 'arte salva', 'artes salvas'], ['favoritos', favoritos.length, 'favorito', 'favoritos']]
  conteudo.innerHTML = `
    <h1 class="so-leitor">Início</h1>
    ${aviso}
    <section class="atalhos-conta" aria-label="Atalhos">
      <a class="atalho-arte" href="${BASE}criar-arte/">
        <img src="${urlPublica('img/trabalhos/crie-sua-arte.webp')}" alt="" width="900" height="675" loading="lazy">
        <span><span class="risco">Crie sua arte</span><b>Monte sua arte no editor</b>
          <small>Sem custo de criação: você paga o material e a taxa da plataforma.</small></span>
      </a>
      <a class="atalho" href="${BASE}#catalogo">${icone('shopping-cart')}<b>Fazer um pedido</b><small>Adesivos, placas, banners e mais</small></a>
      <a class="atalho" href="${BASE}#servicos">${icone('clipboard-list')}<b>Pedir orçamento</b><small>Fachadas, plotagem e projetos</small></a>
      <a class="atalho" target="_blank" rel="noopener" href="${linkWhatsApp(loja.whatsapp, 'Olá, Mania Adesivos! Vim pela minha conta no site.')}">${icone('whatsapp')}<b>Falar no WhatsApp</b><small>Atendimento da Mania</small></a>
    </section>
    ${andamento ? `
    <section class="cartao-andamento">
      <div class="cartao-andamento-topo">
        <div><span class="risco">Acompanhe seu pedido</span><h2>Pedido nº ${andamento.numero}</h2>
          <p>${escaparHtml(andamento.pedido_itens.map((i) => `${i.quantidade}x ${i.produto_nome}`).join(', '))} · ${dinheiro(andamento.subtotal)}</p></div>
        <a class="btn btn-claro" href="#pedidos">Ver detalhes</a>
      </div>
      ${progresso(andamento)}
    </section>` : ''}
    <div class="numeros">${numeros.map(([secao, total, um, varios]) => `<a href="#${secao}"><b>${total}</b><span>${total === 1 ? um : varios}</span></a>`).join('')}</div>
    <h2 class="subtitulo-conta">Últimos pedidos</h2>
    ${pedidos.length ? listaPedidos(pedidos.slice(0, 3)) : vazio('Você ainda não fez pedidos.', `<a class="btn" href="${BASE}#catalogo">Ver produtos</a>`)}`
}

// ---------- Pedidos ----------
let mensagensNovas = {} // 'pedido:id' → quantidade de mensagens da equipe ainda não lidas
let equipe = null // funcionários (foto e cargo de quem cuida do pedido)

/** Tudo que os cartões precisam além dos pedidos: mensagens novas, fotos dos produtos e a equipe. */
async function prepararCartoes() {
  const [novas, , eq] = await Promise.all([
    naoLidas({ daEquipe: true }).catch(() => ({})), obterCatalogo().catch(() => null), equipe ?? carregarEquipe().catch(() => null),
  ])
  mensagensNovas = novas
  equipe = eq
}

/**
 * "Quem cuida": quem foi encaminhado para o pedido ou, enquanto ninguém assume, quem cuida
 * daquele tipo de serviço. Mostra foto, nome, cargo e o serviço.
 */
function quemCuida(r, tipo) {
  const areas = equipe?.areas ?? []
  const categoria = tipo === 'pedido' ? catalogo?.produtos.find((p) => p.id === r.pedido_itens[0]?.produto_id)?.categoria : null
  const area = tipo === 'pedido' ? areas.find((a) => a.grupo === 'loja' && a.categoria === categoria) : areas.find((a) => a.grupo === 'sob-medida' && a.nome === r.servico)
  const id = r.responsavel ?? (tipo === 'pedido' ? responsavelPorCategoria(areas, categoria) : responsavelPorServico(areas, r.servico))
  const f = equipe?.funcionarios?.find((x) => x.id === id)
  const servico = area?.nome ?? (tipo === 'pedido' ? '' : r.servico)
  return `<div class="quem-cuida">
    ${f?.foto ? `<img src="${urlPublica(f.foto)}" alt="" width="56" height="56" loading="lazy">` : `<span class="quem-cuida-logo">${icone('users')}</span>`}
    <span class="quem-cuida-texto"><small>Quem cuida do seu ${tipo === 'pedido' ? 'pedido' : 'orçamento'}</small>
      <b>${escaparHtml(f?.nome ?? 'Equipe Mania Adesivos')}${f ? ` <em>${escaparHtml(f.cargo)}</em>` : ''}</b>
      <span>${f ? `Responsável por ${escaparHtml(servico || 'este serviço')}${r.responsavel ? '' : ' · assume quando o atendimento começar'}` : 'Em breve uma pessoa da equipe assume o seu atendimento.'}</span></span>
  </div>`
}

const fotoDoProduto = (id) => catalogo?.produtos.find((p) => p.id === id)?.imagem

/** O que pede a atenção do cliente neste pedido (mensagem nova, pronto para retirar). */
function atencaoDoPedido(p) {
  const novas = mensagensNovas[`pedido:${p.id}`] ?? 0
  if (novas) return { icone: 'message-circle', texto: `${plural(novas, 'mensagem nova', 'mensagens novas')} da equipe sobre este pedido.`, acao: 'mensagens' }
  if (p.status === 'pronto') return { icone: 'bell-ring', texto: p.entrega === 'entrega' ? 'Seu pedido está pronto e sai para entrega em breve.' : 'Seu pedido está pronto! Pode buscar na loja.', acao: 'loja' }
  return null
}

const botaoMensagens = (tipo, r) => {
  const novas = mensagensNovas[`${tipo}:${r.id}`] ?? 0
  return `<button type="button" class="btn ${novas ? '' : 'btn-claro'}" data-chat-tipo="${tipo}" data-chat-id="${escaparHtml(r.id)}" data-chat-numero="${r.numero}">
    ${icone('message-circle', 'icone icone-p')}Mensagens${novas ? ` <span class="selo-mensagens">${novas}</span>` : ''}</button>`
}

function listaPedidos(pedidos) {
  return `<div class="lista-conta">${pedidos.map((p) => {
    const atencao = atencaoDoPedido(p)
    const itens = p.pedido_itens
    return `
    <details class="cartao-pedido${atencao ? ' pede-atencao' : ''}"${atencao ? ' open' : ''}>
      <summary>
        <span class="cartao-pedido-icone" aria-hidden="true">${icone(p.status === 'entregue' ? 'check' : 'package')}</span>
        <span class="linha-titulo"><b>Pedido nº ${p.numero}</b>
          <small>${data(p.criado_em)} · ${escaparHtml(itens[0]?.produto_nome ?? '')}${itens.length > 1 ? ` e mais ${plural(itens.length - 1, 'item', 'itens')}` : ''}</small></span>
        ${atencao ? `<span class="selo-atencao">${icone(atencao.icone, 'icone icone-p')}<span>Novidade</span></span>` : ''}
        ${etiqueta(p.status, STATUS_PEDIDO)}
        <b class="linha-valor">${dinheiro(p.subtotal)}</b>
        ${icone('chevron-down', 'icone icone-p seta')}
      </summary>
      ${atencao ? `<p class="aviso-atencao">${icone(atencao.icone, 'icone icone-p')}<span>${atencao.texto}</span></p>` : ''}
      ${progresso(p)}
      ${quemCuida(p, 'pedido')}
      <h3 class="subtitulo-cartao">${plural(itens.length, 'item', 'itens')} do pedido</h3>
      <ul class="itens-pedido itens-detalhados">${itens.map((i) => {
        const foto = fotoDoProduto(i.produto_id)
        const unitario = i.preco_unitario == null ? null : Number(i.preco_unitario)
        return `
        <li>
          ${foto ? `<img class="foto-item" src="${urlPublica(foto)}" alt="${escaparHtml(i.produto_nome)}" width="88" height="66" loading="lazy">` : `<span class="foto-item">${icone('package')}</span>`}
          <div class="dados-item">
            <b>${escaparHtml(i.produto_nome)}</b>
            <dl>
              <div><dt>Tamanho</dt><dd>${escaparHtml(i.tamanho)}</dd></div>
              <div><dt>Material</dt><dd>${escaparHtml(i.acabamento)}</dd></div>
              <div><dt>Quantidade</dt><dd>${i.quantidade}</dd></div>
              <div><dt>Arte</dt><dd>${escaparHtml(i.arte)}</dd></div>
              ${unitario != null ? `<div><dt>Preço unitário</dt><dd>${dinheiro(unitario)}</dd></div>` : ''}
              ${Number(i.taxa_arte) ? `<div><dt>Taxa da plataforma</dt><dd>${dinheiro(i.taxa_arte)}</dd></div>` : ''}
            </dl>
          </div>
          <b class="total-item">${unitario == null ? 'A combinar' : dinheiro(unitario * i.quantidade + Number(i.taxa_arte || 0))}</b>
        </li>`
      }).join('')}
      </ul>
      ${p.observacoes ? `<div class="obs-pedido"><small>Sua observação</small><p>${escaparHtml(p.observacoes)}</p></div>` : ''}
      <div class="resumo-pedido"><span>Total do pedido</span><b>${dinheiro(p.subtotal)}</b></div>
      <p class="entrega-pedido">${icone(p.entrega === 'entrega' ? 'truck' : 'store', 'icone icone-p')}<span>${p.entrega === 'entrega'
        ? `Entrega: ${escaparHtml(p.endereco)}`
        : `Retirada na loja · ${escaparHtml(loja.endereco.linha1)} <a href="${escaparHtml(loja.mapa)}" target="_blank" rel="noopener">Ver no mapa</a>`}</span></p>
      <div class="acoes-pedido">
        ${botaoMensagens('pedido', p)}
        <a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${linkWhatsApp(loja.whatsapp, `Olá, Mania Adesivos! Quero falar sobre o pedido nº ${p.numero}.`)}">${icone('whatsapp')}WhatsApp</a>
      </div>
    </details>`
  }).join('')}</div>`
}

// ---------- Mensagens (chat do pedido/orçamento) ----------
const dialogoChat = document.createElement('dialog')
dialogoChat.className = 'dialogo-chat'
dialogoChat.setAttribute('aria-labelledby', 'tituloChat')
document.body.append(dialogoChat)
let pararChat = () => {}
dialogoChat.addEventListener('close', () => { pararChat(); desenharSecao() })
dialogoChat.addEventListener('click', (e) => { if (e.target === dialogoChat || e.target.closest('[data-fechar-chat]')) dialogoChat.close() })

function abrirConversa(tipo, id, numero) {
  dialogoChat.innerHTML = `
    <div class="dialogo-topo"><div><h2 id="tituloChat">${tipo === 'pedido' ? 'Pedido' : 'Orçamento'} nº ${numero}</h2>
      <p>Converse com a equipe da Mania. Respondemos no horário de atendimento.</p></div>
      <button type="button" class="btn-fechar" data-fechar-chat aria-label="Fechar">${icone('x')}</button></div>
    <div class="dialogo-corpo" data-chat></div>`
  pararChat = abrirChat(dialogoChat.querySelector('[data-chat]'), { conversa: { tipo, id }, souEquipe: false })
  dialogoChat.showModal()
  dialogoChat.querySelector('textarea')?.focus()
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-chat-id]')
  if (b) { e.preventDefault(); abrirConversa(b.dataset.chatTipo, b.dataset.chatId, b.dataset.chatNumero) }
})

async function secaoPedidos() {
  const [pedidos] = await Promise.all([meusPedidos(), prepararCartoes()])
  conteudo.innerHTML = titulo('Pedidos') + (pedidos.length
    ? listaPedidos(pedidos)
    : vazio('Você ainda não fez pedidos.', `<a class="btn" href="${BASE}#catalogo">Ver produtos</a>`))
}

// ---------- Orçamentos ----------
async function secaoOrcamentos() {
  const [orcamentos] = await Promise.all([meusOrcamentos(), prepararCartoes()])
  conteudo.innerHTML = titulo('Orçamentos') + (orcamentos.length ? `<div class="lista-conta">${orcamentos.map((o) => `
    <article class="linha-conta aberta">
      <div class="cabeca-linha">
        <span class="linha-titulo"><b>Orçamento nº ${o.numero} · ${escaparHtml(o.servico)}</b><small>${data(o.criado_em)}${o.medidas ? ` · ${escaparHtml(o.medidas)}` : ''}</small></span>
        ${etiqueta(o.status, STATUS_ORCAMENTO)}
      </div>
      <p>${escaparHtml(o.detalhes)}</p>
      ${quemCuida(o, 'orcamento')}
      <div class="acoes-pedido">${botaoMensagens('orcamento', o)}</div>
    </article>`).join('')}</div>`
    : vazio('Nenhum orçamento ainda.', `<a class="btn" href="${BASE}#servicos">Pedir orçamento</a>`))
}

// ---------- Minhas artes ----------
async function secaoArtes() {
  const artes = await minhasArtes()
  conteudo.innerHTML = titulo('Minhas artes', `<a class="btn" href="${BASE}criar-arte/">${icone('plus')}Nova arte</a>`) + (artes.length
    ? `<div class="grade-artes">${artes.map((a) => `
      <article class="cartao-arte">
        <div class="previa-arte">${a.previa ? `<img src="${escaparHtml(a.previa)}" alt="">` : icone('image', 'icone icone-g')}</div>
        <div class="cartao-arte-info">
          <b>${escaparHtml(a.nome)}</b>
          <small>${escaparHtml(a.formato)} · atualizada em ${data(a.atualizado_em)}</small>
          <div class="acoes-arte">
            <a class="btn btn-claro" href="${BASE}criar-arte/?arte=${a.id}">${icone('pen-tool', 'icone icone-p')}Editar</a>
            <button type="button" class="btn-texto" data-excluir-arte="${a.id}">${icone('trash-2', 'icone icone-p')}Excluir</button>
          </div>
        </div>
      </article>`).join('')}</div>`
    : vazio('Você ainda não criou nenhuma arte.', `<a class="btn" href="${BASE}criar-arte/">${icone('pen-tool')}Criar minha primeira arte</a>`))
  conteudo.querySelectorAll('[data-excluir-arte]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('Excluir esta arte? Não dá para desfazer.')) return
    try { await excluirArte(Number(b.dataset.excluirArte)); mostrarAviso('Arte excluída'); secaoArtes() } catch (e) { mostrarAviso(e.message) }
  }))
}

// ---------- Favoritos ----------
async function secaoFavoritos() {
  const [ids, { produtos }] = await Promise.all([meusFavoritos(), obterCatalogo()])
  const lista = ids.map((id) => produtos.find((p) => p.id === id)).filter(Boolean)
  conteudo.innerHTML = titulo('Favoritos') + (lista.length ? `<div class="grade-favoritos">${lista.map((p) => `
    <article class="produto">
      <img class="produto-imagem" src="${urlPublica(p.imagem)}" alt="${escaparHtml(p.nome)}" loading="lazy" width="320" height="240">
      <div class="produto-info">
        <h3>${escaparHtml(p.nome)}</h3>
        <span class="preco-rotulo">A partir de</span><div class="preco">${dinheiro(p.precoBase)}</div>
        <div class="acoes-arte">
          <a class="btn" href="${BASE}?produto=${encodeURIComponent(p.id)}#catalogo">Personalizar</a>
          <button type="button" class="btn-texto" data-desfavoritar="${escaparHtml(p.id)}">${icone('heart', 'icone icone-p')}Remover</button>
        </div>
      </div>
    </article>`).join('')}</div>`
    : vazio('Toque no coração dos produtos para guardar aqui.', `<a class="btn" href="${BASE}#catalogo">Ver produtos</a>`))
  conteudo.querySelectorAll('[data-desfavoritar]').forEach((b) => b.addEventListener('click', async () => {
    try { await alternarFavorito(b.dataset.desfavoritar, false); secaoFavoritos() } catch (e) { mostrarAviso(e.message) }
  }))
}

// ---------- Endereços ----------
async function secaoEnderecos() {
  const enderecos = await meusEnderecos()
  conteudo.innerHTML = titulo('Endereços', `<button type="button" class="btn" id="novoEndereco">${icone('plus')}Novo endereço</button>`) + `
    <section class="faixa-retirada" aria-label="Como receber seu pedido">
      <span class="faixa-retirada-icone">${icone('store')}</span>
      <div>
        <b>Por enquanto, os pedidos são retirados na loja</b>
        <p>Ainda estamos organizando as entregas. Quando o pedido ficar pronto, avisamos aqui no site e você busca na Mania Adesivos.</p>
        <ul>
          <li>${icone('map-pin', 'icone icone-p')}${escaparHtml(loja.endereco.linha1)}, ${escaparHtml(loja.endereco.linha2)}</li>
          <li>${icone('clock', 'icone icone-p')}${escaparHtml(loja.horario)}</li>
        </ul>
        <div class="acoes-pedido">
          <a class="btn" href="${escaparHtml(loja.mapa)}" target="_blank" rel="noopener">${icone('map-pin', 'icone icone-p')}Como chegar</a>
          <a class="btn btn-claro" target="_blank" rel="noopener" href="${linkWhatsApp(loja.whatsapp, 'Olá, Mania Adesivos! Queria combinar a retirada do meu pedido.')}">${icone('whatsapp', 'icone icone-p')}Combinar retirada</a>
        </div>
      </div>
    </section>
    <p class="texto-suave texto-pequeno">Pode deixar seus endereços salvos: eles serão usados quando as entregas começarem.</p>
    <div id="formularioEndereco"></div>
    ${enderecos.length ? `<div class="grade-enderecos">${enderecos.map((e) => `
      <article class="cartao-endereco">
        <b>${escaparHtml(e.apelido)} ${e.principal ? '<span class="etiqueta etiqueta-pronto">Principal</span>' : ''}</b>
        <p>${escaparHtml(e.logradouro)}, ${escaparHtml(e.numero)}${e.complemento ? ` — ${escaparHtml(e.complemento)}` : ''}<br>
          ${escaparHtml(e.bairro)}${e.bairro ? ', ' : ''}${escaparHtml(e.cidade)} – ${escaparHtml(e.uf)} · CEP ${escaparHtml(e.cep.replace(/^(\d{5})/, '$1-'))}</p>
        <div class="acoes-arte">
          <button type="button" class="btn btn-claro" data-editar-endereco="${e.id}">Editar</button>
          <button type="button" class="btn-texto" data-excluir-endereco="${e.id}">${icone('trash-2', 'icone icone-p')}Excluir</button>
        </div>
      </article>`).join('')}</div>` : vazio('Nenhum endereço salvo. Ele aparece pronto no checkout.')}`
  porId('novoEndereco').addEventListener('click', () => formularioEndereco({ principal: !enderecos.length }))
  conteudo.querySelectorAll('[data-editar-endereco]').forEach((b) => b.addEventListener('click', () =>
    formularioEndereco(enderecos.find((e) => e.id === Number(b.dataset.editarEndereco)))))
  conteudo.querySelectorAll('[data-excluir-endereco]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('Excluir este endereço?')) return
    try { await excluirEndereco(Number(b.dataset.excluirEndereco)); mostrarAviso('Endereço excluído'); secaoEnderecos() } catch (e) { mostrarAviso(e.message) }
  }))
}

function formularioEndereco(e = {}) {
  const alvo = porId('formularioEndereco')
  alvo.innerHTML = `
    <form class="cartao-formulario" novalidate>
      <h2>${e.id ? 'Editar endereço' : 'Novo endereço'}</h2>
      <div class="estado-erro" role="alert"></div>
      <div class="grade-campos">
        ${campo({ nome: 'apelido', rotulo: 'Nome do endereço', valor: e.apelido ?? 'Casa', max: 30 })}
        ${campo({ nome: 'cep', rotulo: 'CEP', valor: e.cep ?? '', modo: 'numeric', max: 9, auto: 'postal-code' })}
        ${campo({ nome: 'logradouro', rotulo: 'Rua / avenida', valor: e.logradouro ?? '', max: 120, auto: 'address-line1' })}
        ${campo({ nome: 'numero', rotulo: 'Número', valor: e.numero ?? '', max: 10 })}
        ${campo({ nome: 'complemento', rotulo: 'Complemento (opcional)', valor: e.complemento ?? '', max: 60 })}
        ${campo({ nome: 'bairro', rotulo: 'Bairro', valor: e.bairro ?? '', max: 60 })}
        ${campo({ nome: 'cidade', rotulo: 'Cidade', valor: e.cidade ?? 'Contagem', max: 60, auto: 'address-level2' })}
        ${campo({ nome: 'uf', rotulo: 'UF', valor: e.uf ?? 'MG', max: 2 })}
      </div>
      <label class="caixa"><input type="checkbox" name="principal" ${e.principal ? 'checked' : ''}><span>Usar como endereço principal</span></label>
      <div class="acoes-arte"><button class="btn" type="submit">Salvar endereço</button><button class="btn btn-claro" type="button" id="cancelarEndereco">Cancelar</button></div>
    </form>`
  const form = alvo.querySelector('form')
  prepararFormulario(form)
  form.elements.apelido.focus()
  porId('cancelarEndereco').addEventListener('click', () => { alvo.innerHTML = '' })
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault()
    erroGeral(form, '')
    const ok = validar(form, {
      cep: (c) => (apenasDigitos(c.value).length === 8 ? '' : 'CEP com 8 números.'),
      logradouro: (c) => (c.value.trim().length >= 2 ? '' : 'Informe a rua.'),
      numero: (c) => (c.value.trim() ? '' : 'Informe o número (ou S/N).'),
      cidade: (c) => (c.value.trim().length >= 2 ? '' : 'Informe a cidade.'),
      uf: (c) => (/^[a-z]{2}$/i.test(c.value.trim()) ? '' : 'Use a sigla, ex.: MG.'),
    })
    if (!ok) return
    const f = form.elements
    try {
      await ocupado(ev.submitter, 'Salvando…', () => salvarEndereco({
        id: e.id, apelido: f.apelido.value.trim() || 'Casa', cep: apenasDigitos(f.cep.value), logradouro: f.logradouro.value.trim(),
        numero: f.numero.value.trim(), complemento: f.complemento.value.trim(), bairro: f.bairro.value.trim(),
        cidade: f.cidade.value.trim(), uf: f.uf.value.trim().toUpperCase(), principal: f.principal.checked,
      }))
      mostrarAviso('Endereço salvo')
      secaoEnderecos()
    } catch (erro) {
      erroGeral(form, erro.message)
    }
  })
}

// ---------- Meus dados ----------
function secaoDados() {
  conteudo.innerHTML = titulo('Meus dados') + `
    <form class="cartao-formulario" id="formDados" novalidate>
      <h2>Dados pessoais</h2>
      <div class="estado-erro" role="alert"></div>
      <div class="grade-campos">
        ${campo({ nome: 'nome', rotulo: 'Nome completo', iconeNome: 'user', valor: perfil.nome, max: 80, auto: 'name' })}
        ${campo({ nome: 'email', rotulo: 'E-mail', iconeNome: 'mail', valor: perfil.email, extra: 'readonly', dica: 'Para trocar o e-mail, fale com a Mania.' })}
        ${campo({ nome: 'cpf', rotulo: 'CPF', iconeNome: 'id-card', valor: formatarCpf(perfil.cpf ?? ''), mascara: 'cpf', modo: 'numeric', max: 14, extra: perfil.cpf ? 'readonly' : '' })}
        ${campo({ nome: 'telefone', rotulo: 'WhatsApp', iconeNome: 'phone', valor: formatarTelefone(perfil.telefone), mascara: 'telefone', modo: 'tel', max: 16 })}
      </div>
      <button class="btn" type="submit">Salvar dados</button>
    </form>
    <p class="texto-suave texto-pequeno">Foto, tema, e-mails e senha ficam em <a href="#configuracoes">Configurações</a>. Para excluir sua conta e seus dados, fale com a Mania pelo WhatsApp.</p>`

  const dados = porId('formDados')
  prepararFormulario(dados)
  dados.addEventListener('submit', async (e) => {
    e.preventDefault()
    erroGeral(dados, '')
    const f = dados.elements
    const ok = validar(dados, {
      nome: (c) => (nomeCompleto(c.value) ? '' : 'Digite nome e sobrenome.'),
      telefone: (c) => (telefoneParaBanco(c.value) ? '' : 'Digite o WhatsApp com DDD.'),
    })
    if (!ok) return
    try {
      perfil = await ocupado(e.submitter, 'Salvando…', () => atualizarPerfil({
        nome: f.nome.value.trim().replace(/\s+/g, ' '),
        telefone: telefoneParaBanco(f.telefone.value),
        ...(perfil.cpf || !apenasDigitos(f.cpf.value) ? {} : { cpf: apenasDigitos(f.cpf.value) }),
      }))
      desenharQuemSou()
      mostrarAviso('Dados salvos')
    } catch (erro) {
      erroGeral(dados, erro.message)
    }
  })
}

// ---------- Configurações ----------
const PREFERENCIAS_EMAIL = [
  ['email_pedidos', 'package', 'Andamento dos pedidos e orçamentos', 'Quando o pedido for aceito, entrar em produção, ficar pronto ou o orçamento for respondido.'],
  ['email_mensagens', 'message-circle', 'Mensagens da equipe', 'Quando alguém da Mania responder no chat de um pedido.'],
  ['aceita_novidades', 'megaphone', 'Promoções e novidades', 'Ofertas, lançamentos e cupons. Pouco e sem spam.'],
]

async function secaoConfiguracoes() {
  const foto = urlFoto(perfil)
  const tema = temaEscolhido()
  conteudo.innerHTML = titulo('Configurações') + `
    <div class="grade-config">
      <section class="cartao-formulario cartao-config">
        <h2>${icone('camera', 'icone icone-p')}Foto de perfil</h2>
        <div class="config-foto">
          <span class="avatar avatar-grande">${foto ? `<img src="${escaparHtml(foto)}" alt="Sua foto">` : escaparHtml(inicial())}</span>
          <div>
            <p>Aparece no topo da sua conta e para a equipe quando você manda mensagem.</p>
            <div class="acoes-pedido">
              <label class="btn">${icone('image-plus', 'icone icone-p')}${foto ? 'Trocar foto' : 'Escolher foto'}
                <input type="file" accept="image/jpeg,image/png,image/webp" id="arquivoFoto" class="so-leitor"></label>
              ${foto ? `<button type="button" class="btn btn-claro" id="removerFoto">${icone('trash-2', 'icone icone-p')}Remover</button>` : ''}
            </div>
            <small class="texto-suave">JPG, PNG ou WebP. A gente recorta no formato quadrado.</small>
          </div>
        </div>
      </section>

      <section class="cartao-formulario cartao-config">
        <h2>${icone('palette', 'icone icone-p')}Aparência</h2>
        <div class="opcoes-tema" role="radiogroup" aria-label="Tema do site">
          ${Object.entries(TEMAS).map(([valor, nome]) => `
            <label class="opcao-tema tema-${valor}"><input type="radio" name="tema" value="${valor}"${tema === valor ? ' checked' : ''}>
              <span class="miniatura-tema" aria-hidden="true"><i></i><i></i><i></i></span>
              <span>${nome}</span></label>`).join('')}
        </div>
        <small class="texto-suave">Automático segue o modo claro ou escuro do seu celular ou computador.</small>
      </section>

      <section class="cartao-formulario cartao-config">
        <h2>${icone('mail', 'icone icone-p')}E-mails que você recebe</h2>
        <ul class="lista-preferencias">${PREFERENCIAS_EMAIL.map(([nome, ic, rotulo, dica]) => `
          <li><label>
            <span class="preferencia-icone">${icone(ic, 'icone icone-p')}</span>
            <span><b>${rotulo}</b><small>${dica}</small></span>
            <input type="checkbox" role="switch" class="interruptor" name="${nome}"${perfil[nome] !== false && (nome !== 'aceita_novidades' || perfil[nome]) ? ' checked' : ''}>
          </label></li>`).join('')}
        </ul>
        <p class="nota-config">${icone('info', 'icone icone-p')}<span>E-mails da conta (confirmar e-mail, recuperar ou trocar a senha) sempre chegam, porque protegem o seu acesso. As notificações no site (o sininho lá em cima) também continuam.</span></p>
      </section>

      <section class="cartao-formulario cartao-config">
        <form id="formSenha" novalidate>
          <h2>${icone('lock', 'icone icone-p')}Trocar senha</h2>
          <div class="estado-erro" role="alert"></div>
          <div class="grade-campos">
            ${campo({ nome: 'senha', rotulo: 'Nova senha', tipo: 'password', iconeNome: 'lock', auto: 'new-password', max: 72, dica: 'Pelo menos 8 caracteres, com letras e números.' })}
            ${campo({ nome: 'confirmacao', rotulo: 'Repita a nova senha', tipo: 'password', iconeNome: 'lock', auto: 'new-password', max: 72 })}
          </div>
          ${barraForcaSenha()}
          <button class="btn btn-escuro" type="submit">Trocar senha</button>
        </form>
        <p class="nota-config">${icone('whatsapp', 'icone icone-p')}<span>Esqueceu a senha? Hoje o código chega por e-mail. Em breve também vai dar para receber o código de recuperação pelo WhatsApp da Mania.</span></p>
      </section>
    </div>`

  // Foto
  porId('arquivoFoto').addEventListener('change', async (e) => {
    const arquivo = e.target.files[0]
    if (!arquivo) return
    if (!/^image\/(jpeg|png|webp)$/.test(arquivo.type)) return mostrarAviso('Use uma imagem JPG, PNG ou WebP.')
    try {
      perfil = await trocarFoto(await fotoQuadrada(arquivo))
      desenharQuemSou()
      mostrarAviso('Foto atualizada')
      secaoConfiguracoes()
    } catch (erro) { mostrarAviso(erro.message) }
  })
  porId('removerFoto')?.addEventListener('click', async () => {
    if (!confirm('Remover sua foto de perfil?')) return
    try { perfil = await removerFoto(); desenharQuemSou(); mostrarAviso('Foto removida'); secaoConfiguracoes() } catch (erro) { mostrarAviso(erro.message) }
  })

  // Tema: aplica na hora
  conteudo.querySelectorAll('input[name="tema"]').forEach((r) => r.addEventListener('change', () => { definirTema(r.value); mostrarAviso(`Tema: ${TEMAS[r.value]}`) }))

  // E-mails: salva cada interruptor ao mudar
  conteudo.querySelectorAll('.lista-preferencias .interruptor').forEach((chave) => chave.addEventListener('change', async () => {
    chave.disabled = true
    try {
      perfil = await atualizarPerfil({ [chave.name]: chave.checked })
      mostrarAviso(chave.checked ? 'Você vai receber esses e-mails' : 'Pronto, não enviamos mais esses e-mails')
    } catch (erro) {
      chave.checked = !chave.checked
      mostrarAviso(erro.message)
    } finally { chave.disabled = false }
  }))

  const senha = porId('formSenha')
  prepararFormulario(senha)
  senha.addEventListener('submit', async (e) => {
    e.preventDefault()
    erroGeral(senha, '')
    const ok = validar(senha, {
      senha: (c) => (senhaValida(c.value) ? '' : 'Use pelo menos 8 caracteres, com letras e números.'),
      confirmacao: (c) => (c.value === senha.elements.senha.value ? '' : 'As senhas não são iguais.'),
    })
    if (!ok) return
    try {
      await ocupado(e.submitter, 'Salvando…', () => trocarSenha(senha.elements.senha.value))
      senha.reset()
      mostrarAviso('Senha alterada')
    } catch (erro) {
      erroGeral(senha, erro.message)
    }
  })
}

// ---------- Navegação ----------
const PAGINAS = { inicio: secaoInicio, pedidos: secaoPedidos, orcamentos: secaoOrcamentos, artes: secaoArtes, favoritos: secaoFavoritos, enderecos: secaoEnderecos, dados: secaoDados, configuracoes: secaoConfiguracoes }

const secaoAtual = () => (location.hash.slice(1) in PAGINAS ? location.hash.slice(1) : 'inicio')
/** Redesenha a seção atual sem o "Carregando…" (ex.: depois de ler mensagens). */
const desenharSecao = () => PAGINAS[secaoAtual()]().catch(() => {})

async function mostrarSecao() {
  const secao = secaoAtual()
  document.title = `${SECOES[secao]} | Minha conta | Mania Adesivos`
  document.querySelectorAll('[data-secao]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.secao === secao))
  document.querySelector(`[data-secao="${secao}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' })
  conteudo.innerHTML = '<p class="estado-carregando">Carregando…</p>'
  try {
    await PAGINAS[secao]()
  } catch {
    conteudo.innerHTML = titulo(SECOES[secao]) + erroCarregar()
  }
  conteudo.querySelector('h1')?.setAttribute('tabindex', '-1')
}

// O botão de tema do topo também muda a escolha mostrada em Configurações.
document.addEventListener('tema-mudou', (e) => {
  const opcao = conteudo.querySelector(`input[name="tema"][value="${e.detail}"]`)
  if (opcao) opcao.checked = true
})

const inicial = () => (perfil.nome || perfil.email).trim()[0]?.toUpperCase() ?? '?'

function desenharQuemSou() {
  const foto = urlFoto(perfil)
  porId('quemSou').innerHTML = `<a class="avatar" href="#configuracoes" title="Trocar foto">${foto ? `<img src="${escaparHtml(foto)}" alt="">` : escaparHtml(inicial())}</a>
    <span><small>Minha conta</small><b>Olá, ${escaparHtml(primeiroNome(perfil.nome) || 'cliente')}!</b><span>${escaparHtml(perfil.email)}</span></span>`
}

const irParaLogin = () => location.replace(`${BASE}entrar/?voltar=${encodeURIComponent(location.pathname + location.hash)}`)

async function iniciar() {
  inserirIcones()
  porId('botaoWhatsapp').href = linkWhatsApp(loja.whatsapp, 'Olá, Mania Adesivos! Vim pela minha conta no site.')
  if (!loginDisponivel) return location.replace(`${BASE}entrar/`)
  if (!(await sessaoAtual())) return irParaLogin()
  try {
    perfil = await meuPerfil()
  } catch {
    conteudo.innerHTML = erroCarregar()
    return
  }
  if (!perfil) return irParaLogin()
  desenharQuemSou()
  criarSininho(porId('lugarSininho'), {
    perfilId: perfil.id,
    abrirLink: (link) => { if (location.hash === `#${link}`) mostrarSecao(); else location.hash = link },
  })
  porId('linkEquipe').classList.toggle('oculto', !ehEquipe(perfil))
  porId('sairConta').addEventListener('click', async () => { await sair(); location.replace(BASE) })
  aoMudarSessao((sessao, evento) => { if (evento === 'SIGNED_OUT') location.replace(BASE) })
  window.addEventListener('hashchange', mostrarSecao)
  mostrarSecao()
}

iniciar()
