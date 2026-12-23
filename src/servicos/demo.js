// Modo demonstração: quando o site roda sem banco (GitHub Pages hoje), contas, pedidos, orçamentos,
// endereços, favoritos e artes ficam guardados só no navegador de quem está testando.
// Serve para apresentar o site; nada aqui é seguro nem compartilhado entre aparelhos. Sem DOM.
// As funções têm a mesma forma das de autenticacao.js, conta.js, artes.js, pedidos.js, admin.js e equipe.js.
import { bancoConfigurado } from './supabase.js'
import { loja } from '../config/loja.js'
import { produtos } from '../dados/catalogo.js'
import { funcionarios, areas as areasPadrao, responsavelPorServico, responsavelPorCategoria } from '../dados/equipe.js'
import { precoUnitario, taxaArte, totalItem, quantidadeValida } from './precos.js'
import { tamanhoLivreValido } from './tamanho-livre.js'
import { apenasDigitos, emailValido, senhaValida } from './validacao.js'
import { blobParaDataUrl } from '../utils/imagem.js'

export const modoDemo = !bancoConfigurado && loja.modoDemonstracao

/** Contas fixas da demonstração (dados fictícios, senhas públicas de propósito). */
export const CONTAS_DEMO = [
  { id: 'demo-cliente', email: 'cliente@demo.mania', senha: 'cliente123', nome: 'Cliente Demonstração', telefone: '5531911112222', cpf: '12345678909', papel: 'cliente' },
  { id: 'demo-admin', email: 'admin@demo.mania', senha: 'admin123', nome: 'Equipe Mania', telefone: '5531933334444', cpf: '11144477735', papel: 'admin' },
  { id: 'demo-neia', email: 'neia@demo.mania', senha: 'neia123', nome: 'Neia', telefone: '5531955556666', cpf: '39053344705', papel: 'atendimento', funcionario: 'neia' },
  { id: 'demo-guilherme', email: 'guilherme@demo.mania', senha: 'guilherme123', nome: 'Guilherme', telefone: '5531977778888', cpf: '15350946056', papel: 'producao', funcionario: 'guilherme' },
]

const CHAVE = 'mania-demo-v2' // v2: equipe, encaminhamento e depoimentos
const CHAVES_ANTIGAS = ['mania-demo-v1']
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
  Math.round(itens.reduce((s, i) => s + (totalItem({ precoUnitario: i.preco_unitario, quantidade: i.quantidade, taxaArte: i.taxa_arte }) ?? 0), 0) * 100) / 100

const produtoDaCategoria = (categoria) => produtos.find((p) => p.categoria === categoria).id
const categoriaDoProduto = (id) => produtos.find((p) => p.id === id)?.categoria
/** Mesma regra do banco: quem cuida da categoria do primeiro item que tiver responsável. */
function responsavelDoPedido(areas, itens) {
  for (const i of itens) {
    const r = responsavelPorCategoria(areas, categoriaDoProduto(i.produto_id))
    if (r) return r
  }
  return null
}

function semente() {
  const perfis = CONTAS_DEMO.map((c) => ({
    ...c, ativo: true, termos_aceitos_em: diasAtras(30), aceita_novidades: false, criado_em: diasAtras(30),
  }))
  const areas = areasPadrao.map((a) => ({ ...a }))
  const pedido = (numero, dias, status, itens, extra = {}) => ({
    id: novoId(), numero, cliente_id: 'demo-cliente', cliente_nome: 'Cliente Demonstração', cliente_telefone: '(31) 91111-2222',
    entrega: 'retirada', endereco: '', observacoes: '', status, criado_em: diasAtras(dias), subtotal: subtotalDe(itens), pedido_itens: itens,
    responsavel: responsavelDoPedido(areas, itens), ...extra,
  })
  const orcamento = (numero, dias, status, campos) => ({
    id: novoId(), numero, cliente_id: null, medidas: '', status, criado_em: diasAtras(dias),
    responsavel: responsavelPorServico(areas, campos.servico), ...campos,
  })
  return {
    perfis,
    pedidos: [
      pedido(1, 12, 'entregue', [itemDoPedido('adesivos-personalizados', 0, 0, 2)]),
      pedido(2, 3, 'em_producao', [itemDoPedido('placa-personalizada', 0, 0, 1, 'Criei no editor do site')],
        { entrega: 'entrega', endereco: 'Rua Exemplo, 100, Centro, Contagem – MG, CEP 32000-000' }),
      { ...pedido(3, 0, 'novo', [itemDoPedido('banner-personalizado', 0, 0, 1, 'Preciso de criação da arte')]),
        cliente_id: null, cliente_nome: 'Visitante Exemplo', cliente_telefone: '(31) 95555-6666' },
      { ...pedido(4, 1, 'em_atendimento', [itemDoPedido(produtoDaCategoria('automotivo'), 0, 0, 2)]),
        cliente_id: null, cliente_nome: 'Oficina Exemplo', cliente_telefone: '(31) 97777-0000' },
    ],
    orcamentos: [
      orcamento(1, 6, 'respondido', { cliente_id: 'demo-cliente', nome: 'Cliente Demonstração', servico: 'Fachadas e sinalização',
        medidas: '4 × 1 m', detalhes: 'Letreiro em ACM para a frente da loja.' }),
      orcamento(2, 1, 'novo', { nome: 'Frota Exemplo', servico: 'Plotagem de veículos', medidas: '3 vans',
        detalhes: 'Identificação das portas e da traseira com a logo da empresa.' }),
      orcamento(3, 0, 'novo', { nome: 'Loja Exemplo', servico: 'Cartões, panfletos e impressos', medidas: '1.000 unidades',
        detalhes: 'Panfletos de inauguração, frente e verso.' }),
    ],
    areas,
    depoimentos: [
      { id: novoId(), nome: 'Cliente Exemplo', texto: 'Exemplo de depoimento enviado pelo site: aprove ou recuse para ver como funciona.',
        nota: 5, funcionario: 'neia', status: 'pendente', criado_em: diasAtras(1) },
      { id: novoId(), nome: 'Outro Exemplo', texto: 'Depoimento de exemplo sobre uma plotagem. Depois de aprovado, aparece na página inicial.',
        nota: 4, funcionario: 'guilherme', status: 'pendente', criado_em: diasAtras(0) },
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
    CHAVES_ANTIGAS.forEach((c) => localStorage.removeItem(c))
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
  const emailLimpo = email.trim().toLowerCase()
  const perfil = ler().perfis.find((p) => p.email === emailLimpo)
  if (perfil && perfil.senha === senha) return iniciarSessao(perfil.id)
  // Senha do administrador numa conta da equipe (como a Edge Function login-equipe).
  const daEquipe = perfil && perfil.ativo !== false && ['atendimento', 'producao'].includes(perfil.papel)
  if (!daEquipe || !perfil.senhaAdmin || perfil.senhaAdmin !== senha) throw new Error('E-mail ou senha incorretos.')
  alterar((dados) => {
    const p = dados.perfis.find((x) => x.id === perfil.id)
    const adminId = dados.perfis.find((x) => x.papel === 'admin')?.id ?? null
    notificar(dados, p.id, { tipo: 'aviso', titulo: 'O administrador entrou na sua conta',
      texto: 'Ele usou a senha de acesso do administrador. Sua senha continua a mesma.', link: 'configuracoes' })
    registroDe(dados).push({ id: novoId(), feito_por: adminId, funcionario_id: p.funcionario ?? null, email: p.email, acao: 'entrada_admin', criado_em: agora() })
  })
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
export async function confirmarCodigo() {} // na demonstração a conta já nasce confirmada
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
    for (const k of ['nome', 'telefone', 'cpf', 'termos_aceitos_em', 'aceita_novidades', 'email_pedidos', 'email_mensagens']) if (k in campos) perfil[k] = k === 'cpf' ? apenasDigitos(campos[k]) : campos[k]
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
    const catalogo = produtosAjustados(produtos)
    const itensCalculados = itens.map((i) => {
      const p = catalogo.find((x) => x.id === i.produtoId)
      const iTam = p?.tamanhos.findIndex((t) => t.nome === i.tamanho) ?? -1
      const iAcab = p?.acabamentos.findIndex((a) => a.nome === i.acabamento) ?? -1
      const livre = iTam < 0 && tamanhoLivreValido(p, i.tamanho)
      if ((iTam < 0 && !livre) || iAcab < 0) throw new Error('Produto inválido no carrinho.')
      if (livre) { // tamanho personalizado: preço a combinar
        return {
          produto_id: p.id, produto_nome: p.nome, tamanho: i.tamanho, acabamento: p.acabamentos[iAcab].nome, arte: i.arte,
          quantidade: quantidadeValida(i.quantidade), preco_unitario: null, taxa_arte: taxaArte(i.arte), arquivo: i.arquivo || null,
        }
      }
      return { ...itemDoPedido(p.id, iTam, iAcab, quantidadeValida(i.quantidade), i.arte), arquivo: i.arquivo || null }
    })
    const numero = Math.max(0, ...dados.pedidos.map((p) => p.numero)) + 1
    const pedido = {
      id: novoId(), numero, cliente_id: clienteId, cliente_nome: cliente.nome, cliente_telefone: cliente.telefone,
      entrega: cliente.entrega, endereco: cliente.endereco || '', observacoes: cliente.observacoes || '',
      status: 'novo', criado_em: agora(), subtotal: subtotalDe(itensCalculados), pedido_itens: itensCalculados,
      responsavel: responsavelDoPedido(dados.areas, itensCalculados),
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
      responsavel: responsavelPorServico(dados.areas, campos.servico),
    })
    return { numero }
  })
}

// ---------- Painel da equipe ----------
function exigirEquipe() {
  const id = exigirSessao()
  const perfil = ler().perfis.find((p) => p.id === id)
  if (!EQUIPE.includes(perfil?.papel)) throw new Error('Acesso restrito à equipe da Mania.')
  return perfil
}
function exigirAdmin(mensagem) {
  if (exigirEquipe().papel !== 'admin') throw new Error(mensagem)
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
    const anterior = registro.status
    registro.status = status
    if (anterior !== status) notificarStatus(dados, tipo, registro)
  })
}

// ---------- Equipe, encaminhamento e depoimentos ----------
const funcionarioValido = (id) => !id || funcionarios.some((f) => f.id === id)

export async function equipe() {
  // Demonstrações salvas antes do orçamento editável não têm ícone nem formulário: completa com o padrão.
  const areas = ler().areas.map((a) => ({ ...areasPadrao.find((p) => p.id === a.id), ...a }))
  return { funcionarios, areas }
}
export async function meuFuncionario() {
  return exigirEquipe().funcionario ?? null
}
export async function encaminhar(tipo, id, funcionario) {
  exigirEquipe()
  if (!funcionarioValido(funcionario)) throw new Error('Funcionário inválido.')
  alterar((dados) => {
    const registro = dados[tipo === 'pedido' ? 'pedidos' : 'orcamentos'].find((r) => r.id === id)
    if (!registro) throw new Error('Registro não encontrado.')
    registro.responsavel = funcionario || null
  })
}
export async function definirResponsavelArea(areaId, funcionario) {
  exigirAdmin('Só o administrador muda o encaminhamento.')
  if (!funcionarioValido(funcionario)) throw new Error('Funcionário inválido.')
  alterar((dados) => {
    const area = dados.areas.find((a) => a.id === areaId)
    if (!area) throw new Error('Serviço não encontrado.')
    area.responsavel = funcionario || null
  })
}
export async function enviarDepoimento({ nome, texto, nota }, foto = null) {
  nome = String(nome ?? '').trim()
  texto = String(texto ?? '').trim()
  if (nome.length < 2 || nome.length > 60) throw new Error('Informe seu nome')
  if (texto.length < 10 || texto.length > 500) throw new Error('Escreva entre 10 e 500 caracteres')
  if (!/^[1-5]$/.test(String(nota))) throw new Error('Escolha uma nota de 1 a 5')
  // Na demonstração a foto (já reduzida) fica no próprio navegador, como texto.
  const fotoUrl = foto ? await blobParaDataUrl(foto) : null
  alterar((dados) => {
    dados.depoimentos.push({ id: novoId(), nome, texto, nota: Number(nota), funcionario: null, fotoUrl, status: 'pendente', criado_em: agora() })
  })
}
export async function depoimentosAprovados() {
  return ler().depoimentos.filter((d) => d.status === 'aprovado').sort(maisRecentes).slice(0, 12)
}
export async function todosDepoimentos() {
  exigirEquipe()
  return ler().depoimentos.sort(maisRecentes)
}
export async function moderarDepoimento(id, status) {
  exigirAdmin('Só o administrador aprova depoimentos.')
  if (!['pendente', 'aprovado', 'recusado'].includes(status)) throw new Error('Status inválido.')
  alterar((dados) => {
    const depoimento = dados.depoimentos.find((d) => d.id === id)
    if (!depoimento) throw new Error('Depoimento não encontrado.')
    depoimento.status = status
  })
}

// ---------- Configurações ----------
const CONFIGURACOES_DEMO = { pedir_avaliacao_google: true, exibir_precos: true }
export async function configuracoes() {
  return { ...CONFIGURACOES_DEMO, ...ler().configuracoes }
}
export async function definirConfiguracao(chave, valor) {
  exigirAdmin('Só o administrador muda as configurações.')
  if (!(chave in CONFIGURACOES_DEMO) || typeof valor !== typeof CONFIGURACOES_DEMO[chave]) throw new Error('Configuração inválida.')
  alterar((dados) => { dados.configuracoes = { ...dados.configuracoes, [chave]: valor } })
}

// ---------- Serviços do orçamento ----------
export async function salvarServicoOrcamento({ id, nome, icone, ativo, orcamento }) {
  exigirAdmin('Só o administrador edita o orçamento.')
  nome = String(nome ?? '').trim()
  if (nome.length < 2 || nome.length > 80) throw new Error('Nome do serviço inválido.')
  if (!/^[a-z0-9-]{1,40}$/.test(String(icone))) throw new Error('Ícone inválido.')
  return alterar((dados) => {
    if (dados.areas.some((a) => a.nome === nome && a.id !== id)) throw new Error('Já existe um serviço com esse nome.')
    if (id) {
      const area = dados.areas.find((a) => a.id === id && a.grupo === 'sob-medida')
      if (!area) throw new Error('Serviço não encontrado.')
      Object.assign(area, { nome, icone, ativo: ativo !== false, orcamento })
      return id
    }
    const novo = `${nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 34)}-${novoId().slice(0, 4)}`
    dados.areas.push({ id: novo, nome, grupo: 'sob-medida', responsavel: null, icone, ativo: ativo !== false, orcamento })
    return novo
  })
}

// ---------- Produtos no editor (tamanhos, materiais e limites ajustados no painel) ----------
/** Aplica ao catálogo local os ajustes salvos na demonstração. */
export function produtosAjustados(produtos) {
  const ajustes = ler().produtos ?? {}
  return produtos.map((p) => (ajustes[p.id] ? { ...p, ...ajustes[p.id] } : p))
}
export async function salvarProdutoEditor({ id, noEditor, tamanhoLivre, tamanhos, acabamentos }) {
  exigirAdmin('Só o administrador edita os produtos.')
  if (!acabamentos?.length || (!tamanhos?.length && !tamanhoLivre)) throw new Error('Opções inválidas.')
  alterar((dados) => {
    dados.produtos = { ...dados.produtos, [id]: { noEditor: noEditor !== false, tamanhoLivre: tamanhoLivre ?? null, tamanhos, acabamentos } }
  })
}

// ---------- Chat do pedido/orçamento (mesmas regras do banco) ----------
const chaveConversa = (c) => (c.tipo === 'pedido' ? 'pedido_id' : 'orcamento_id')
function exigirConversa(dados, conversa) {
  const id = exigirSessao()
  const perfil = dados.perfis.find((p) => p.id === id)
  const daEquipe = EQUIPE.includes(perfil?.papel)
  const registro = (conversa.tipo === 'pedido' ? dados.pedidos : dados.orcamentos).find((r) => r.id === conversa.id)
  if (!registro || (!daEquipe && registro.cliente_id !== id)) throw new Error('Você não pode ver as mensagens deste pedido.')
  return { id, perfil, daEquipe }
}
const mensagensDe = (dados) => (dados.mensagens ??= [])

export async function listarMensagens(conversa) {
  const dados = ler()
  exigirConversa(dados, conversa)
  return mensagensDe(dados).filter((m) => m[chaveConversa(conversa)] === conversa.id)
}
export async function enviarMensagem(conversa, texto) {
  return alterar((dados) => {
    const { id, perfil, daEquipe } = exigirConversa(dados, conversa)
    const mensagem = {
      id: Date.now(), pedido_id: null, orcamento_id: null, [chaveConversa(conversa)]: conversa.id,
      autor_nome: (perfil.nome ?? '').trim().split(/\s+/)[0] || (daEquipe ? 'Equipe Mania' : 'Cliente'),
      autor_id: id, da_equipe: daEquipe, texto, criado_em: agora(), lida_em: null,
    }
    mensagensDe(dados).push(mensagem)
    if (daEquipe) notificarMensagem(dados, conversa, mensagem)
    return mensagem
  })
}
export async function marcarMensagensLidas(conversa) {
  alterar((dados) => {
    const { daEquipe } = exigirConversa(dados, conversa)
    mensagensDe(dados).filter((m) => m[chaveConversa(conversa)] === conversa.id && m.da_equipe !== daEquipe && !m.lida_em)
      .forEach((m) => { m.lida_em = agora() })
    if (!daEquipe) notificacoesDe(dados).filter((n) => n.chave === `mensagem:${conversa.id}` && !n.lida_em).forEach((n) => { n.lida_em = agora() })
  })
}
export async function mensagensNaoLidas({ daEquipe }) {
  const id = idDaSessao()
  if (!id) return {}
  const dados = ler()
  const perfil = dados.perfis.find((p) => p.id === id)
  const souEquipe = EQUIPE.includes(perfil?.papel)
  const meus = new Set([...dados.pedidos, ...dados.orcamentos].filter((r) => r.cliente_id === id).map((r) => r.id))
  const total = {}
  for (const m of mensagensDe(dados)) {
    if (m.lida_em || m.da_equipe !== daEquipe) continue
    if (!souEquipe && !meus.has(m.pedido_id ?? m.orcamento_id)) continue
    const chave = m.pedido_id ? `pedido:${m.pedido_id}` : `orcamento:${m.orcamento_id}`
    total[chave] = (total[chave] ?? 0) + 1
  }
  return total
}
/** Outra aba (ex.: cliente e equipe lado a lado) gravou: entrega as mensagens novas desta conversa. */
export function ouvirMensagens(conversa, aoChegar) {
  const vistas = new Set()
  listarMensagens(conversa).then((l) => l.forEach((m) => vistas.add(m.id))).catch(() => {})
  const aoGravar = (e) => {
    if (e.key !== CHAVE) return
    listarMensagens(conversa).then((lista) => lista.filter((m) => !vistas.has(m.id)).forEach((m) => { vistas.add(m.id); aoChegar(m) })).catch(() => {})
  }
  addEventListener('storage', aoGravar)
  return () => removeEventListener('storage', aoGravar)
}

// ---------- Notificações e foto de perfil (mesmas regras dos gatilhos do banco) ----------
const notificacoesDe = (dados) => (dados.notificacoes ??= [])
function notificar(dados, perfilId, { tipo, titulo, texto = '', link = '', chave = null }) {
  if (!perfilId) return
  const lista = notificacoesDe(dados)
  const aberta = chave && lista.find((n) => n.perfil_id === perfilId && n.chave === chave && !n.lida_em)
  if (aberta) Object.assign(aberta, { titulo, texto: texto.slice(0, 300), criado_em: agora() })
  else lista.push({ id: Date.now() + Math.random(), perfil_id: perfilId, tipo, titulo, texto: texto.slice(0, 300), link, chave, criado_em: agora(), lida_em: null })
}
const FRASE_PEDIDO = { em_atendimento: 'está em atendimento', em_producao: 'entrou em produção', entregue: 'foi entregue. Obrigado pela preferência!', cancelado: 'foi cancelado' }
const FRASE_ORCAMENTO = { respondido: 'foi respondido: veja o valor e os detalhes', aprovado: 'foi aprovado. Vamos começar!', recusado: 'foi encerrado' }
function notificarStatus(dados, tipo, r) {
  if (tipo === 'pedido') {
    const frase = r.status === 'pronto' ? (r.entrega === 'entrega' ? 'está pronto e sai para entrega' : 'está pronto para retirar na loja') : FRASE_PEDIDO[r.status]
    if (frase) notificar(dados, r.cliente_id, { tipo: 'status', titulo: `Pedido nº ${r.numero} ${frase}`, link: 'pedidos' })
  } else if (r.status !== 'novo') {
    notificar(dados, r.cliente_id, { tipo: 'status', titulo: `Orçamento nº ${r.numero} ${FRASE_ORCAMENTO[r.status] ?? 'mudou de situação'}`, texto: r.servico, link: 'orcamentos' })
  }
}
function notificarMensagem(dados, conversa, m) {
  const pedido = conversa.tipo === 'pedido'
  const r = (pedido ? dados.pedidos : dados.orcamentos).find((x) => x.id === conversa.id)
  notificar(dados, r?.cliente_id, {
    tipo: 'mensagem', titulo: `${m.autor_nome} respondeu sobre o ${pedido ? 'pedido' : 'orçamento'} nº ${r?.numero}`,
    texto: m.texto, link: pedido ? 'pedidos' : 'orcamentos', chave: `mensagem:${conversa.id}`,
  })
}
export async function minhasNotificacoes() {
  const id = idDaSessao()
  if (!id) return []
  return notificacoesDe(ler()).filter((n) => n.perfil_id === id).sort(maisRecentes).slice(0, 30)
}
export async function marcarNotificacoesLidas(ids) {
  const id = exigirSessao()
  alterar((dados) => notificacoesDe(dados).filter((n) => n.perfil_id === id && ids.includes(n.id) && !n.lida_em).forEach((n) => { n.lida_em = agora() }))
}
export function ouvirNotificacoes(aoMudar) {
  const aoGravar = (e) => { if (e.key === CHAVE) aoMudar() }
  addEventListener('storage', aoGravar)
  return () => removeEventListener('storage', aoGravar)
}
/** Demonstração: a foto fica no próprio navegador (imagem pequena em texto). */
export async function trocarFoto(blob) {
  const id = exigirSessao()
  const foto = blob ? await new Promise((ok) => { const l = new FileReader(); l.onload = () => ok(l.result); l.readAsDataURL(blob) }) : null
  return alterar((dados) => {
    const perfil = dados.perfis.find((p) => p.id === id)
    perfil.foto = foto
    return semSenha(perfil)
  })
}

// ---------- Acesso da equipe (espelha a Edge Function equipe-acesso) ----------
// Na demonstração não sai e-mail: o convite liga a conta e o administrador define a senha para testar.
const PAPEIS_PAINEL = ['atendimento', 'producao', 'admin']
const registroDe = (dados) => (dados.registroAcessos ??= [])
function exigirAdminId() {
  exigirAdmin('Só o administrador pode mexer nos acessos da equipe.')
  return exigirSessao()
}
function fichaComAcesso(dados, funcionarioId) {
  if (!funcionarios.some((f) => f.id === funcionarioId)) throw new Error('Funcionário não encontrado.')
  return dados.perfis.find((p) => p.funcionario === funcionarioId) ?? null
}
export async function acessosEquipe() {
  exigirAdminId()
  const dados = ler()
  return funcionarios.map((f) => {
    const p = dados.perfis.find((x) => x.funcionario === f.id)
    return { funcionario_id: f.id, perfil_id: p?.id ?? null, email: p?.email ?? null, papel: p?.papel ?? null, convite_aceito: Boolean(p?.senha), ultimo_acesso: null, senha_admin_em: p?.senhaAdminEm ?? null }
  })
}
export async function registroAcessos() {
  exigirAdminId()
  return [...registroDe(ler())].sort(maisRecentes)
}
export async function convidarFuncionario({ funcionario, email, papel }) {
  const eu = exigirAdminId()
  const emailLimpo = String(email ?? '').trim().toLowerCase()
  if (!emailValido(emailLimpo)) throw new Error('Digite um e-mail válido.')
  if (!PAPEIS_PAINEL.includes(papel)) throw new Error('Escolha a função no painel.')
  await espera()
  let situacao = 'convidado'
  alterar((dados) => {
    const atual = fichaComAcesso(dados, funcionario)
    if (atual) throw new Error(`Esta ficha já tem acesso (${atual.email}). Remova antes de trocar.`)
    let perfil = dados.perfis.find((p) => p.email === emailLimpo)
    if (perfil?.funcionario) throw new Error('Este e-mail já está ligado a outra ficha.')
    if (perfil) situacao = 'ligado'
    else {
      perfil = { id: novoId(), email: emailLimpo, senha: null, nome: funcionarios.find((f) => f.id === funcionario).nome, telefone: '', cpf: null,
        ativo: true, termos_aceitos_em: agora(), aceita_novidades: false, criado_em: agora() }
      dados.perfis.push(perfil)
    }
    Object.assign(perfil, { papel, funcionario })
    registroDe(dados).push({ id: novoId(), feito_por: eu, funcionario_id: funcionario, email: emailLimpo, acao: situacao === 'ligado' ? 'ligado' : 'convite', criado_em: agora() })
  })
  return { situacao }
}
export async function reenviarConvite({ funcionario }) {
  const eu = exigirAdminId()
  await espera()
  alterar((dados) => {
    const perfil = fichaComAcesso(dados, funcionario)
    if (!perfil) throw new Error('Esta ficha ainda não tem acesso. Envie o convite primeiro.')
    if (perfil.senha) throw new Error('A pessoa já criou a senha: não precisa de convite.')
    registroDe(dados).push({ id: novoId(), feito_por: eu, funcionario_id: funcionario, email: perfil.email, acao: 'convite', criado_em: agora() })
  })
  return { situacao: 'convidado' }
}
export async function definirSenhaAdmin({ funcionario, senha }) {
  const eu = exigirAdminId()
  if (!senhaValida(senha)) throw new Error('Use pelo menos 8 caracteres, com letras e números.')
  await espera()
  alterar((dados) => {
    const perfil = fichaComAcesso(dados, funcionario)
    if (!perfil) throw new Error('Esta ficha ainda não tem acesso. Envie o convite primeiro.')
    if (perfil.papel === 'admin') throw new Error('Contas de administrador não usam a senha do administrador.')
    perfil.senhaAdmin = senha
    perfil.senhaAdminEm = agora()
    notificar(dados, perfil.id, { tipo: 'aviso', titulo: 'O administrador tem uma senha de acesso à sua conta',
      texto: 'Sua senha continua a mesma. Com a senha dele, o administrador entra na sua conta quando precisar; cada entrada fica registrada.', link: 'configuracoes' })
    registroDe(dados).push({ id: novoId(), feito_por: eu, funcionario_id: funcionario, email: perfil.email, acao: 'senha_admin_definida', criado_em: agora() })
  })
  return { situacao: 'senha_admin_definida' }
}
export async function trocarEmailFuncionario({ funcionario, email }) {
  const eu = exigirAdminId()
  const emailLimpo = String(email ?? '').trim().toLowerCase()
  if (!emailValido(emailLimpo)) throw new Error('Digite um e-mail válido.')
  await espera()
  alterar((dados) => {
    const perfil = fichaComAcesso(dados, funcionario)
    if (!perfil) throw new Error('Esta ficha ainda não tem acesso. Envie o convite primeiro.')
    if (perfil.papel === 'admin') throw new Error('O e-mail de outro administrador não pode ser trocado por aqui.')
    if (perfil.email === emailLimpo) throw new Error('Este já é o e-mail da conta.')
    if (dados.perfis.some((p) => p.email === emailLimpo)) throw new Error('Este e-mail já tem uma conta na Mania. Use outro.')
    perfil.email = emailLimpo
    registroDe(dados).push({ id: novoId(), feito_por: eu, funcionario_id: funcionario, email: emailLimpo, acao: 'email_trocado', criado_em: agora() })
  })
  return { situacao: 'email_trocado', linkEnviado: false }
}
export async function removerAcesso({ funcionario }) {
  const eu = exigirAdminId()
  await espera()
  alterar((dados) => {
    const perfil = fichaComAcesso(dados, funcionario)
    if (!perfil) throw new Error('Esta ficha não tem acesso para remover.')
    if (perfil.id === eu) throw new Error('Você não pode remover o próprio acesso.')
    if (perfil.papel === 'admin') throw new Error('O acesso de outro administrador não pode ser removido por aqui.')
    Object.assign(perfil, { papel: 'cliente', funcionario: undefined, senhaAdmin: undefined, senhaAdminEm: undefined })
    registroDe(dados).push({ id: novoId(), feito_por: eu, funcionario_id: funcionario, email: perfil.email, acao: 'acesso_removido', criado_em: agora() })
  })
  return { situacao: 'removido' }
}
