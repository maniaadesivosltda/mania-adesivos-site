import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  cpfValido, formatarCpf, telefoneParaBanco, formatarTelefone, emailValido, senhaValida, nomeCompleto, caminhoDeVolta,
} from '../src/servicos/validacao.js'
import { medidasDoTamanho, produtosDoEditor, medidaLivre, areaDeTrabalho, SANGRIA_MM } from '../src/editor/medidas.js'
import { taxaArte, totalItem } from '../src/servicos/precos.js'
import { criarCarrinho } from '../src/servicos/carrinho.js'
import { produtos, opcoesArte } from '../src/dados/catalogo.js'

const ARTE_EDITOR = opcoesArte.find((o) => o.soEditor).nome

test('CPF: dígitos verificadores, repetidos e máscara', () => {
  assert.ok(cpfValido('529.982.247-25'))
  assert.ok(!cpfValido('529.982.247-24'))
  assert.ok(!cpfValido('111.111.111-11'))
  assert.ok(!cpfValido('123'))
  assert.equal(formatarCpf('52998224725'), '529.982.247-25')
})

test('telefone: DDD obrigatório, salvo com 55 e exibido com máscara', () => {
  assert.equal(telefoneParaBanco('(31) 98888-7777'), '5531988887777')
  assert.equal(telefoneParaBanco('319'), '')
  assert.equal(formatarTelefone('5531988887777'), '(31) 98888-7777')
})

test('e-mail, senha e nome completo', () => {
  assert.ok(emailValido('ana.teste@example.com'))
  assert.ok(!emailValido('ana@'))
  assert.ok(senhaValida('senhaForte123'))
  assert.ok(!senhaValida('somenteletras'))
  assert.ok(!senhaValida('abc1'))
  assert.ok(nomeCompleto('Ana Teste'))
  assert.ok(!nomeCompleto('Ana'))
})

test('caminho de volta só aceita páginas do próprio site', () => {
  const opcoes = { origem: 'https://site.test', base: '/loja/' }
  assert.equal(caminhoDeVolta('/loja/conta/#pedidos', opcoes), '/loja/conta/#pedidos')
  assert.equal(caminhoDeVolta('https://outro.test/loja/', opcoes), '/loja/')
  assert.equal(caminhoDeVolta('//outro.test/loja/', opcoes), '/loja/')
  assert.equal(caminhoDeVolta('javascript:alert(1)', opcoes), '/loja/')
  assert.equal(caminhoDeVolta('/loja/entrar/', opcoes), '/loja/')
  assert.equal(caminhoDeVolta('/fora/', opcoes), '/loja/')
  assert.equal(caminhoDeVolta('', opcoes), '/loja/')
})

test('editor: medidas a partir do nome do tamanho', () => {
  assert.deepEqual(medidasDoTamanho('60 × 90 cm'), { larguraMm: 600, alturaMm: 900 })
  assert.deepEqual(medidasDoTamanho('5x5 cm'), { larguraMm: 50, alturaMm: 50 })
  assert.deepEqual(medidasDoTamanho('1,5 × 0,5 m'), { larguraMm: 1500, alturaMm: 500 })
  assert.equal(medidasDoTamanho('1 m²'), null)
  assert.equal(medidasDoTamanho('Médio'), null)
  assert.ok(produtosDoEditor(produtos).length > 0)
  produtosDoEditor(produtos).forEach((p) => assert.ok(p.tamanhoLivre || p.tamanhos.some((t) => medidasDoTamanho(t.nome)), p.id))
  assert.equal(produtosDoEditor([{ ...produtos[0], noEditor: false }]).length, 0)
  assert.equal(produtosDoEditor([{ ...produtos[0], tamanhos: [{ nome: '1 m²', fator: 1 }], tamanhoLivre: null }]).length, 0)
})

test('editor: medida livre em cm dentro dos limites', () => {
  const limites = { minimo: 2, maximo: 100 }
  assert.equal(medidaLivre('12,5', limites), 12.5)
  assert.equal(medidaLivre(' 100 ', limites), 100)
  assert.equal(medidaLivre('1,9', limites), null)
  assert.equal(medidaLivre('abc', limites), null)
  assert.equal(medidaLivre('', limites), null)
})

test('editor: área de trabalho inclui a sangria e mantém a proporção', () => {
  const a = areaDeTrabalho({ larguraMm: 200, alturaMm: 300 })
  assert.equal(a.totalLarguraMm, 200 + 2 * SANGRIA_MM)
  assert.equal(a.totalAlturaMm, 300 + 2 * SANGRIA_MM)
  assert.equal(a.altura, 1000)
  assert.ok(Math.abs(a.largura / a.altura - a.totalLarguraMm / a.totalAlturaMm) < 0.002)
})

test('taxa da plataforma só para arte criada no editor', () => {
  assert.equal(taxaArte(ARTE_EDITOR), 5)
  assert.equal(taxaArte('Tenho arte pronta (PDF vetorial)'), 0)
  assert.equal(taxaArte('opção inventada'), 0)
  assert.equal(totalItem({ precoUnitario: 34.9, quantidade: 2, taxaArte: 5 }), 74.8)
})

test('carrinho: taxa por item do editor e caminho do arquivo validado', () => {
  const placa = produtos.find((p) => p.id === 'placa-personalizada')
  const base = { produtoId: placa.id, tamanho: placa.tamanhos[0].nome, acabamento: placa.acabamentos[0].nome, quantidade: 2 }
  const caminho = 'entrada/5fc47451-bfea-4a6a-9980-4037b66686ef/placa.pdf'
  const c = criarCarrinho({ buscarProduto: (id) => produtos.find((p) => p.id === id), armazenamento: null, chave: 'k' })
  c.adicionar({ ...base, arte: ARTE_EDITOR, arquivo: 'placa.pdf', caminho })
  c.adicionar({ ...base, arte: ARTE_EDITOR, arquivo: 'outra.pdf', caminho: '../../segredo.pdf' })
  const [editor, adulterado] = c.itens()
  assert.equal(editor.caminho, caminho)
  assert.equal(editor.taxaArte, 5)
  assert.equal(adulterado.caminho, '')
  assert.equal(c.subtotal(), Math.round((editor.precoUnitario * 4 + 10) * 100) / 100)
})

test('carrinho: tamanho personalizado fica a combinar e respeita os limites', async () => {
  const { nomeTamanhoLivre, lerTamanhoLivre } = await import('../src/servicos/tamanho-livre.js')
  const c = criarCarrinho({ buscarProduto: (id) => produtos.find((p) => p.id === id), armazenamento: null, chave: 'k' })
  const base = { produtoId: 'adesivos-personalizados', acabamento: 'Vinil brilho', arte: 'Criei no editor do site', quantidade: 2 }
  c.adicionar({ ...base, tamanho: '5 × 5 cm' })
  c.adicionar({ ...base, tamanho: nomeTamanhoLivre(25.5, 40), previa: 'data:image/jpeg;base64,AAAA' })
  const [pronto, livre] = c.itens()
  assert.equal(livre.tamanho, 'Personalizado: 25,5 × 40 cm')
  assert.equal(livre.precoUnitario, null)
  assert.equal(livre.previa, 'data:image/jpeg;base64,AAAA')
  assert.equal(c.subtotal(), Math.round((pronto.precoUnitario * 2 + pronto.taxaArte) * 100) / 100)
  assert.equal(c.temItemACombinar(), true)
  assert.deepEqual(lerTamanhoLivre('Personalizado: 25,5 × 40 cm'), { largura: 25.5, altura: 40 })
  assert.throws(() => c.adicionar({ ...base, tamanho: nomeTamanhoLivre(500, 40) })) // acima do máximo (100 cm)
  assert.throws(() => c.adicionar({ ...base, produtoId: 'rotulos-etiquetas', acabamento: 'Papel adesivo', tamanho: 'Personalizado: 1 × 1 cm' }))
  c.adicionar({ ...base, tamanho: '8 × 8 cm', previa: 'javascript:alert(1)' })
  assert.equal(c.itens()[2].previa, '') // prévia que não é JPEG em base64 é descartada
})
