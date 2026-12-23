// Modo demonstração: quando o site roda sem banco (GitHub Pages hoje), contas, pedidos, orçamentos,
// endereços, favoritos e artes ficam guardados só no navegador de quem está testando.
// Serve para apresentar o site; nada aqui é seguro nem compartilhado entre aparelhos. Sem DOM.
// As funções têm a mesma forma das de autenticacao.js, conta.js, artes.js, pedidos.js e admin.js.
import { bancoConfigurado } from './supabase.js'
import { loja } from '../config/loja.js'
import { produtos } from '../dados/catalogo.js'
import { precoUnitario, taxaArte, totalItem, quantidadeValida } from './precos.js'
import { apenasDigitos } from './validacao.js'

export const modoDemo = !bancoConfigurado && loja.modoDemonstracao

/** Contas fixas da demonstração (dados fictícios, senhas públicas de propósito). */
export const CONTAS_DEMO = [
  { id: 'demo-cliente', email: 'cliente@demo.mania', senha: 'cliente123', nome: 'Cliente Demonstração', telefone: '5531911112222', cpf: '12345678909', papel: 'cliente' },
  { id: 'demo-admin', email: 'admin@demo.mania', senha: 'admin123', nome: 'Equipe Mania', telefone: '5531933334444', cpf: '11144477735', papel: 'admin' },
]

const CHAVE = 'mania-demo-v1'
const CHAVE_SESSAO = 'mania-demo-sessao'
const CHAVE_MANTER = 'mania-manter-conectado'
const EQUIPE = ['admin', 'atendimento', 'producao']

const agora = () => new Date().toISOString()
const diasAtras = (n) => new Date(Date.now() - n * 864e5).toISOString()
const novoId = () => crypto.randomUUID()

// ---------- Armazenamento ----------
function itemDoPedido(produtoId, iTam, iAcab, quantidade, arte = 'Tenho arte pronta (PDF vetorial)') {
  const p = produtos.find((x) => x.id === produtoId)
  return {
    produto_id: p.id, produto_nome: p.nome, tamanho: p.tamanhos[iTam].nome, acabamento: p.acabamentos[iAcab].nome,
    arte, quantidade, preco_unitario: precoUnitario(p, iTam, iAcab), taxa_arte: taxaArte(arte),
  }
}
const subtotalDe = (itens) =>
  Math.round(itens.reduce((s, i) => s + totalItem({ precoUnitario: i.preco_unitario, quantidade: i.quantidade, taxaArte: i.taxa_arte }), 0) * 100) / 100

function semente() {
  const perfis = CONTAS_DEMO.map((c) => ({
    ...c, ativo: true, termos_aceitos_em: diasAtras(30), aceita_novidades: false, criado_em: diasAtras(30),
  }))
  const pedido = (numero, dias, status, itens, extra = {}) => ({
    id: novoId(), numero, cliente_id: 'demo-cliente', cliente_nome: 'Cliente Demonstração', cliente_telefone: '(31) 91111-2222',
    entrega: 'retirada', endereco: '', observacoes: '', status, criado_em: diasAtras(dias), subtotal: subtotalDe(itens), pedido_itens: itens, ...extra,
  })
  return {
    perfis,
    pedidos: [
      pedido(1, 12, 'entregue', [itemDoPedido('adesivos-personalizados', 0, 0, 2)]),
      pedido(2, 3, 'em_producao', [itemDoPedido('placa-personalizada', 0, 0, 1, 'Criei no editor do site')],
        { entrega: 'entrega', endereco: 'Rua Exemplo, 100, Centro, Contagem – MG, CEP 32000-000' }),
      { ...pedido(3, 0, 'novo', [itemDoPedido('banner-personalizado', 0, 0, 1, 'Preciso de criação da arte')]),
        cliente_id: null, cliente_nome: 'Visitante Exemplo', cliente_telefone: '(31) 95555-6666' },
    ],
    orcamentos: [
      { id: novoId(), numero: 1, cliente_id: 'demo-cliente', nome: 'Cliente Demonstração',
        servico: 'Fachadas e sinalização', medidas: '4 × 1 m', detalhes: 'Letreiro em ACM para a frente da loja.', status: 'respondido', criado_em: diasAtras(6) },
    ],
    enderecos: [
      { id: novoId(), cliente_id: 'demo-cliente', apelido: 'Casa', cep: '32000000', logradouro: 'Rua Exemplo', numero: '100',
        complemento: '', bairro: 'Centro', cidade: 'Contagem', uf: 'MG', principal: true, criado_em: diasAtras(20) },
    ],
    favoritos: [{ cliente_id: 'demo-cliente', produto_id: 'adesivos-personalizados', criado_em: diasAtras(5) }],
    artes: [],
  }
}

function ler() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE))
    if (salvo?.perfis) return salvo
  } catch { /* dado corrompido: recomeça */ }
  const novo = semente()
  gravar(novo)
  return novo
}
function gravar(dados) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(dados))
  } catch {
    throw new Error('O armazenamento do navegador está cheio. Exclua artes antigas da demonstração.')
  }
}
function alterar(fn) {
  const dados = ler()
  const resultado = fn(dados)
  gravar(dados)
  return resultado
}

/** Volta a demonstração ao estado inicial (contas e exemplos). */
export function reiniciarDemo() {
  localStorage.removeItem(CHAVE)
  sair()
}

// ---------- Sessão ----------
const ouvintes = new Set()
const manter = () => { try { return localStorage.getItem(CHAVE_MANTER) !== '0' } catch { return true } }
const idDaSessao = () => localStorage.getItem(CHAVE_SESSAO) ?? sessionStorage.getItem(CHAVE_SESSAO)

function sessaoDe(id) {
  const perfil = id && ler().perfis.find((p) => p.id === id && p.ativo)
  return perfil ? { user: { id: perfil.id, email: perfil.email } } : null
}
function avisar(evento) {
  const sessao = sessaoDe(idDaSessao())
  ouvintes.forEach((fn) => setTimeout(() => fn(sessao, evento), 0))
}
function iniciarSessao(id) {
  localStorage.removeItem(CHAVE_SESSAO)
  sessionStorage.removeItem(CHAVE_SESSAO)
  ;(manter() ? localStorage : sessionStorage).setItem(CHAVE_SESSAO, id)
  avisar('SIGNED_IN')
}
if (modoDemo && typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === CHAVE_SESSAO) avisar(e.newValue ? 'SIGNED_IN' : 'SIGNED_OUT') })
}

const espera = () => new Promise((r) => setTimeout(r, 250)) // dá tempo de ver o "Entrando…"

export async function entrarComEmail(email, senha) {
  await espera()
  const perfil = ler().perfis.find((p) => p.email === email.trim().toLowerCase())
  if (!perfil || perfil.senha !== senha) throw new Error('E-mail ou senha incorretos.')
  iniciarSessao(perfil.id)
}
export async function entrarComCpf(cpf, senha) {
  await espera()
  const perfil = ler().perfis.find((p) => p.cpf === apenasDigitos(cpf))
  if (!perfil || perfil.senha !== senha) throw new Error('CPF ou senha incorretos.')
  iniciarSessao(perfil.id)
}
export async function entrarComGoogle() {
  throw new Error('Na demonstração, entre com e-mail ou CPF.')
}
export async function cadastrar({ nome, email, senha, telefone, cpf, aceitaNovidades }) {
  await espera()
  const id = alterar((dados) => {
    const emailLimpo = email.trim().toLowerCase()
    if (dados.perfis.some((p) => p.email === emailLimpo)) throw new Error('Já existe uma conta com este e-mail. Tente entrar.')
    if (dados.perfis.some((p) => p.cpf === apenasDigitos(cpf))) throw new Error('Este CPF já tem conta. Entre com ele ou recupere a senha.')
    const perfil = { id: novoId(), email: emailLimpo, senha, nome, telefone, cpf: apenasDigitos(cpf), papel: 'cliente', ativo: true,
      termos_aceitos_em: agora(), aceita_novidades: Boolean(aceitaNovidades), criado_em: agora() }
    dados.perfis.push(perfil)
    return perfil.id
  })
  iniciarSessao(id) // na demonstração não há e-mail de confirmação
  return { precisaConfirmar: false }
}
export async function cpfEmUso(cpf) {
  return ler().perfis.some((p) => p.cpf === apenasDigitos(cpf))
}
export async function reenviarConfirmacao() {}
export async function pedirNovaSenha() {
  throw new Error('Na demonstração não enviamos e-mails. Use as contas de teste.')
}
export async function trocarSenha(senha) {
  const id = idDaSessao()
  alterar((dados) => {
    const perfil = dados.perfis.find((p) => p.id === id)
    if (!perfil) throw new Error('Entre na sua conta primeiro.')
    if (perfil.senha === senha) throw new Error('A nova senha precisa ser diferente da anterior.')
    perfil.senha = senha
  })
}
export async function sair() {
  localStorage.removeItem(CHAVE_SESSAO)
  sessionStorage.removeItem(CHAVE_SESSAO)
  avisar('SIGNED_OUT')
}
export async function sessaoAtual() {
  return sessaoDe(idDaSessao())
}
export function aoMudarSessao(callback) {
  ouvintes.add(callback)
  setTimeout(() => callback(sessaoDe(idDaSessao()), 'INITIAL_SESSION'), 0)
  return () => ouvintes.delete(callback)
}

// ---------- Conta ----------
function exigirSessao() {
  const id = idDaSessao()
  if (!sessaoDe(id)) throw new Error('Entre na sua conta primeiro.')
  return id
}
const semSenha = ({ senha, ...perfil }) => perfil

export async function meuPerfil() {
  const id = idDaSessao()
  const perfil = id && ler().perfis.find((p) => p.id === id)
  return perfil ? semSenha(perfil) : null
}
export async function atualizarPerfil(campos) {
  const id = exigirSessao()
  return alterar((dados) => {
    const perfil = dados.perfis.find((p) => p.id === id)
    if (campos.cpf && perfil.cpf && apenasDigitos(campos.cpf) !== perfil.cpf) throw new Error('Para alterar o CPF, fale com a Mania.')
    if (campos.cpf && dados.perfis.some((p) => p.id !== id && p.cpf === apenasDigitos(campos.cpf))) throw new Error('Este CPF já está cadastrado em outra conta.')
    for (const k of ['nome', 'telefone', 'cpf', 'termos_aceitos_em', 'aceita_novidades']) if (k in campos) perfil[k] = k === 'cpf' ? apenasDigitos(campos[k]) : campos[k]
    return semSenha(perfil)
  })
}
const maisRecentes = (a, b) => b.criado_em.localeCompare(a.criado_em)

export async function meusPedidos() {
  const id = exigirSessao()
  return ler().pedidos.filter((p) => p.cliente_id === id).sort(maisRecentes)
}
export async function meusOrcamentos() {
  const id = exigirSessao()
  return ler().orcamentos.filter((o) => o.cliente_id === id).sort(maisRecentes)
}
export async function meusEnderecos() {
  const id = exigirSessao()
  return ler().enderecos.filter((e) => e.cliente_id === id)
    .sort((a, b) => Number(b.principal) - Number(a.principal) || a.criado_em.localeCompare(b.criado_em))
}
export async function salvarEndereco(endereco) {
  const id = exigirSessao()
  alterar((dados) => {
    if (endereco.principal) dados.enderecos.filter((e) => e.cliente_id === id).forEach((e) => { e.principal = false })
    const existente = endereco.id && dados.enderecos.find((e) => e.id === endereco.id && e.cliente_id === id)
    if (existente) Object.assign(existente, endereco)
    else dados.enderecos.push({ ...endereco, id: novoId(), cliente_id: id, criado_em: agora() })
  })
}
export async function excluirEndereco(enderecoId) {
  const id = exigirSessao()
  alterar((dados) => { dados.enderecos = dados.enderecos.filter((e) => !(e.id === enderecoId && e.cliente_id === id)) })
}
export async function meusFavoritos() {
  const id = idDaSessao()
  return ler().favoritos.filter((f) => f.cliente_id === id).sort(maisRecentes).map((f) => f.produto_id)
}
export async function alternarFavorito(produtoId, favoritar) {
  const id = exigirSessao()
  alterar((dados) => {
    dados.favoritos = dados.favoritos.filter((f) => !(f.cliente_id === id && f.produto_id === produtoId))
    if (favoritar) dados.favoritos.push({ cliente_id: id, produto_id: produtoId, criado_em: agora() })
  })
  return favoritar
}

// ---------- Artes ----------
export async function minhasArtes() {
  const id = exigirSessao()
  return ler().artes.filter((a) => a.cliente_id === id)
    .sort((a, b) => b.atualizado_em.localeCompare(a.atualizado_em))
    .map(({ conteudo, ...a }) => ({ ...a, formato: a.tamanho }))
}
export async function abrirArte(arteId) {
  const id = exigirSessao()
  const arte = ler().artes.find((a) => a.id === arteId && a.cliente_id === id)
  if (!arte) throw new Error('Arte não encontrada.')
  return arte
}
export async function salvarArte({ id: arteId, nome, produtoId, tamanho, larguraMm, alturaMm, conteudo, previa }) {
  const id = exigirSessao()
  return alterar((dados) => {
    const campos = { nome: nome.trim().slice(0, 60) || 'Minha arte', produto_id: produtoId, tamanho, largura_mm: larguraMm, altura_mm: alturaMm, conteudo, previa, atualizado_em: agora() }
    const existente = arteId && dados.artes.find((a) => a.id === arteId && a.cliente_id === id)
    if (existente) { Object.assign(existente, campos); return existente.id }
    const nova = { ...campos, id: novoId(), cliente_id: id, criado_em: agora() }
    dados.artes.push(nova)
    return nova.id
  })
}
export async function excluirArte(arteId) {
  const id = exigirSessao()
  alterar((dados) => { dados.artes = dados.artes.filter((a) => !(a.id === arteId && a.cliente_id === id)) })
}

// ---------- Pedidos e orçamentos (mesma regra do banco: preço recalculado aqui) ----------
export async function registrarPedido(cliente, itens) {
  const clienteId = idDaSessao() && sessaoDe(idDaSessao()) ? idDaSessao() : null
  return alterar((dados) => {
    const itensCalculados = itens.map((i) => {
      const p = produtos.find((x) => x.id === i.produtoId)
      const iTam = p?.tamanhos.findIndex((t) => t.nome === i.tamanho) ?? -1
      const iAcab = p?.acabamentos.findIndex((a) => a.nome === i.acabamento) ?? -1
      if (iTam < 0 || iAcab < 0) throw new Error('Produto inválido no carrinho.')
      return { ...itemDoPedido(p.id, iTam, iAcab, quantidadeValida(i.quantidade), i.arte), arquivo: i.arquivo || null }
    })
    const numero = Math.max(0, ...dados.pedidos.map((p) => p.numero)) + 1
    const pedido = {
      id: novoId(), numero, cliente_id: clienteId, cliente_nome: cliente.nome, cliente_telefone: cliente.telefone,
      entrega: cliente.entrega, endereco: cliente.endereco || '', observacoes: cliente.observacoes || '',
      status: 'novo', criado_em: agora(), subtotal: subtotalDe(itensCalculados), pedido_itens: itensCalculados,
    }
    dados.pedidos.push(pedido)
    return { numero, subtotal: pedido.subtotal }
  })
}
export async function registrarOrcamento(campos) {
  const clienteId = sessaoDe(idDaSessao()) ? idDaSessao() : null
  return alterar((dados) => {
    const numero = Math.max(0, ...dados.orcamentos.map((o) => o.numero)) + 1
    dados.orcamentos.push({
      id: novoId(), numero, cliente_id: clienteId, nome: campos.nome,
      servico: campos.servico, medidas: campos.medidas || '', detalhes: campos.detalhes || '', status: 'novo', criado_em: agora(),
    })
    return { numero }
  })
}

// ---------- Painel da equipe ----------
function exigirEquipe() {
  const id = exigirSessao()
  const perfil = ler().perfis.find((p) => p.id === id)
  if (!EQUIPE.includes(perfil?.papel)) throw new Error('Acesso restrito à equipe da Mania.')
}
export async function todosPedidos() {
  exigirEquipe()
  return ler().pedidos.sort(maisRecentes)
}
export async function todosOrcamentos() {
  exigirEquipe()
  return ler().orcamentos.sort(maisRecentes)
}
export async function todosClientes() {
  exigirEquipe()
  const dados = ler()
  return dados.perfis.map((p) => ({ ...semSenha(p), pedidos: dados.pedidos.filter((x) => x.cliente_id === p.id).length }))
    .sort((a, b) => a.nome.localeCompare(b.nome))
}
export async function alterarStatus(tipo, id, status) {
  exigirEquipe()
  alterar((dados) => {
    const registro = dados[tipo === 'pedido' ? 'pedidos' : 'orcamentos'].find((r) => r.id === id)
    if (!registro) throw new Error('Registro não encontrado.')
    registro.status = status
  })
}
