import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'

// Armazenamento falso do navegador para o modo demonstração.
function armazenamento() {
  const dados = new Map()
  return { getItem: (k) => dados.get(k) ?? null, setItem: (k, v) => dados.set(k, String(v)), removeItem: (k) => dados.delete(k), clear: () => dados.clear() }
}
globalThis.localStorage = armazenamento()
globalThis.sessionStorage = armazenamento()
const demo = await import('../src/servicos/demo.js')
const [CLIENTE, EQUIPE] = demo.CONTAS_DEMO

beforeEach(async () => {
  localStorage.clear()
  sessionStorage.clear()
})

test('demonstração liga sem banco', () => {
  assert.equal(demo.modoDemo, true)
})

test('login por e-mail e CPF, senha errada recusada', async () => {
  await assert.rejects(demo.entrarComEmail(CLIENTE.email, 'errada1'), /incorretos/)
  await demo.entrarComCpf('123.456.789-09', CLIENTE.senha)
  assert.equal((await demo.sessaoAtual()).user.email, CLIENTE.email)
  await demo.sair()
  assert.equal(await demo.sessaoAtual(), null)
})

test('pedido recalcula o preço e ignora valor vindo do navegador', async () => {
  await demo.entrarComEmail(CLIENTE.email, CLIENTE.senha)
  const { numero, subtotal } = await demo.registrarPedido(
    { nome: 'Teste', telefone: '(31) 90000-0000', entrega: 'retirada' },
    [{ produtoId: 'placa-personalizada', tamanho: '20 × 30 cm', acabamento: 'PVC', arte: 'Criei no editor do site', quantidade: 2, precoUnitario: 0.01 }],
  )
  assert.equal(numero, 5) // a demonstração começa com 4 pedidos de exemplo
  assert.equal(subtotal, 74.8)
  assert.equal((await demo.meusPedidos())[0].numero, 5)
})

test('cliente não acessa o painel da equipe; equipe acessa e muda status', async () => {
  await demo.entrarComEmail(CLIENTE.email, CLIENTE.senha)
  await assert.rejects(demo.todosPedidos(), /restrito/)
  await demo.entrarComEmail(EQUIPE.email, EQUIPE.senha)
  const pedidos = await demo.todosPedidos()
  await demo.alterarStatus('pedido', pedidos[0].id, 'pronto')
  assert.equal((await demo.todosPedidos())[0].status, 'pronto')
})

test('cadastro novo entra direto e não repete e-mail nem CPF', async () => {
  const dados = { nome: 'Nova Pessoa', email: 'nova@example.com', senha: 'senha1234', telefone: '5531900000000', cpf: '52998224725' }
  assert.deepEqual(await demo.cadastrar(dados), { precisaConfirmar: false })
  assert.equal((await demo.meuPerfil()).nome, 'Nova Pessoa')
  await assert.rejects(demo.cadastrar(dados), /e-mail/)
  await assert.rejects(demo.cadastrar({ ...dados, email: 'outra@example.com' }), /CPF/)
})

test('orçamento e pedido novos já chegam com o responsável do serviço', async () => {
  await demo.registrarOrcamento({ nome: 'Visitante', servico: 'Plotagem de veículos', detalhes: 'Van inteira' })
  await demo.registrarOrcamento({ nome: 'Visitante', servico: 'Cartões, panfletos e impressos', detalhes: '500 cartões' })
  const admin = demo.CONTAS_DEMO.find((c) => c.papel === 'admin')
  await demo.entrarComEmail(admin.email, admin.senha)
  const orcamentos = await demo.todosOrcamentos()
  assert.equal(orcamentos.find((o) => o.detalhes === 'Van inteira').responsavel, 'guilherme')
  assert.equal(orcamentos.find((o) => o.detalhes === '500 cartões').responsavel, 'neia')
})

test('funcionário encaminha, mas só o administrador muda áreas e aprova depoimentos', async () => {
  const neia = demo.CONTAS_DEMO.find((c) => c.funcionario === 'neia')
  await demo.entrarComEmail(neia.email, neia.senha)
  assert.equal(await demo.meuFuncionario(), 'neia')
  const [pedido] = await demo.todosPedidos()
  await demo.encaminhar('pedido', pedido.id, 'guilherme')
  assert.equal((await demo.todosPedidos()).find((p) => p.id === pedido.id).responsavel, 'guilherme')
  await assert.rejects(demo.encaminhar('pedido', pedido.id, 'inventado'), /inválido/)
  await assert.rejects(demo.definirResponsavelArea('toldos', 'neia'), /administrador/)
  const [depoimento] = await demo.todosDepoimentos()
  await assert.rejects(demo.moderarDepoimento(depoimento.id, 'aprovado'), /administrador/)
})

test('depoimento entra em análise e só aparece depois de aprovado', async () => {
  await assert.rejects(demo.enviarDepoimento({ nome: 'A', texto: 'curto', nota: 9 }), /nome/)
  await demo.enviarDepoimento({ nome: 'Cliente Novo', texto: 'Gostei muito do resultado final.', nota: '5', funcionario: 'neia' })
  assert.equal((await demo.depoimentosAprovados()).length, 0)
  await demo.entrarComEmail(EQUIPE.email, EQUIPE.senha)
  const novo = (await demo.todosDepoimentos()).find((d) => d.nome === 'Cliente Novo')
  assert.equal(novo.status, 'pendente')
  await demo.moderarDepoimento(novo.id, 'aprovado')
  assert.deepEqual((await demo.depoimentosAprovados()).map((d) => d.nome), ['Cliente Novo'])
})
