import { test } from 'node:test'
import assert from 'node:assert/strict'
import { precoUnitario, quantidadeValida } from '../src/servicos/precos.js'
import { filtrarProdutos } from '../src/servicos/catalogo.js'
import { criarCarrinho } from '../src/servicos/carrinho.js'
import { mensagemOrcamento, mensagemPedido, mensagemCarrinho, linkWhatsApp } from '../src/servicos/whatsapp.js'
import { textoDasMedidas, textoTamanho, quantidadeValida as quantidadeDoServico, limparConfigOrcamento } from '../src/servicos/orcamento.js'
import { orcamentoPadrao } from '../src/dados/orcamento.js'
import { validarArquivoArte } from '../src/servicos/arquivos.js'
import { produtos } from '../src/dados/catalogo.js'
import { nomeArquivoSeguro } from '../src/servicos/pedidos.js'
import { mensagemDeErro } from '../src/utils/erros.js'

const produtoTeste = {
  id: 'teste', nome: 'Produto teste', categoria: 'adesivos', descricao: 'vinil', precoBase: 10,
  tamanhos: [{ nome: 'P', fator: 1 }, { nome: 'G', fator: 2 }],
  acabamentos: [{ nome: 'Brilho', fator: 1 }, { nome: 'Fosco', fator: 1.15 }],
}
const buscar = (id) => (id === 'teste' ? produtoTeste : undefined)

function armazenamentoFalso(inicial = {}) {
  const dados = { ...inicial }
  return { getItem: (k) => dados[k] ?? null, setItem: (k, v) => { dados[k] = v }, dados }
}

test('preço unitário multiplica os fatores e arredonda em centavos', () => {
  assert.equal(precoUnitario(produtoTeste, 1, 1), 23)
  assert.equal(precoUnitario({ ...produtoTeste, precoBase: 29.9 }, 0, 1), 34.39)
  assert.throws(() => precoUnitario(produtoTeste, 5, 0))
})

test('quantidade fica entre 1 e 100', () => {
  assert.equal(quantidadeValida('abc'), 1)
  assert.equal(quantidadeValida(-3), 1)
  assert.equal(quantidadeValida(2.7), 2)
  assert.equal(quantidadeValida(999), 100)
})

test('filtro por categoria, busca sem acento e ordenação', () => {
  assert.equal(filtrarProdutos(produtos, { categoria: 'banners' }).length, 2)
  assert.ok(filtrarProdutos(produtos, { busca: 'ROTULOS' }).some((p) => p.id === 'rotulos-etiquetas'))
  const ordenada = filtrarProdutos(produtos, { ordem: 'menorPreco' })
  assert.ok(ordenada[0].precoBase <= ordenada.at(-1).precoBase)
  assert.notEqual(ordenada, produtos)
})

test('catálogo: ids únicos e opções válidas', () => {
  const ids = produtos.map((p) => p.id)
  assert.equal(new Set(ids).size, ids.length)
  produtos.forEach((p) => {
    assert.ok(p.tamanhos.length && p.acabamentos.length, p.id)
    assert.ok(p.precoBase > 0, p.id)
  })
})

test('carrinho junta itens iguais, recalcula preço e salva', () => {
  const armazenamento = armazenamentoFalso()
  const c = criarCarrinho({ buscarProduto: buscar, armazenamento, chave: 'k' })
  const item = { produtoId: 'teste', tamanho: 'G', acabamento: 'Brilho', arte: 'x', arquivo: '', quantidade: 2 }
  c.adicionar(item)
  c.adicionar(item)
  assert.equal(c.itens().length, 1)
  assert.equal(c.totalItens(), 4)
  assert.equal(c.subtotal(), 80)
  assert.ok(armazenamento.dados.k.includes('"quantidade":4'))
})

test('carrinho ignora dados adulterados no navegador', () => {
  const salvo = JSON.stringify([
    { produtoId: 'teste', tamanho: 'P', acabamento: 'Brilho', precoUnitario: 0.01, quantidade: 1 },
    { produtoId: 'inexistente', tamanho: 'P', acabamento: 'Brilho', quantidade: 1 },
    { produtoId: 'teste', tamanho: 'XXL', acabamento: 'Brilho', quantidade: 1 },
  ])
  const c = criarCarrinho({ buscarProduto: buscar, armazenamento: armazenamentoFalso({ k: salvo }), chave: 'k' })
  assert.equal(c.itens().length, 1)
  assert.equal(c.subtotal(), 10)
  const quebrado = criarCarrinho({ buscarProduto: buscar, armazenamento: armazenamentoFalso({ k: '{oops' }), chave: 'k' })
  assert.equal(quebrado.itens().length, 0)
})

test('mensagens do WhatsApp', () => {
  const orc = mensagemOrcamento({ nome: ' Ana ', servico: 'Toldos', medidas: '', detalhes: 'azul' })
  assert.match(orc, /Nome: Ana\n/)
  assert.match(orc, /Medidas: A definir/)
  const ped = mensagemPedido({
    itens: [{ nome: 'Banner', tamanho: 'P', acabamento: 'Lona', arte: 'pronta', arquivo: 'arte.pdf', quantidade: 2, precoUnitario: 10 }],
    cliente: { nome: 'Ana', telefone: '31 9999', entrega: 'entrega', endereco: 'Rua A' },
    subtotal: 20, precosDemonstrativos: true,
  })
  assert.match(ped, /1\. Banner — 2x/)
  assert.match(ped, /valores a confirmar/)
  assert.match(ped, /entrega em Rua A/)
  assert.match(ped, /anexar os arquivos/)
  assert.equal(linkWhatsApp('5531', 'a b&c'), 'https://wa.me/5531?text=a%20b%26c')
})

test('mensagens com número do pedido e arquivos enviados pelo site', () => {
  const ped = mensagemPedido({
    itens: [{ nome: 'Placa', tamanho: 'P', acabamento: 'PVC', arte: 'pronta', arquivo: 'a.pdf', quantidade: 1, precoUnitario: 5 }],
    cliente: { nome: 'Ana', telefone: '31 9999', entrega: 'retirada' },
    subtotal: 5, numero: 42, arquivosRecebidos: true,
  })
  assert.match(ped, /pedido nº 42/)
  assert.match(ped, /enviados pelo site/)
  assert.match(mensagemOrcamento({ nome: 'A', servico: 'B', detalhes: 'C', numero: 7 }), /orçamento nº 7/)
})

test('nome de arquivo seguro para o armazenamento', () => {
  assert.equal(nomeArquivoSeguro('Minha Arte Final (1).PDF'), 'Minha-Arte-Final-1-.PDF')
  assert.equal(nomeArquivoSeguro('../../etc/passwd'), 'etc-passwd')
  assert.equal(nomeArquivoSeguro('ção.pdf'), 'cao.pdf')
  assert.equal(nomeArquivoSeguro('///'), 'arquivo')
})

test('erros do banco: só repassa mensagens de validação conhecidas', () => {
  assert.equal(mensagemDeErro({ message: 'Telefone inválido' }, 'x'), 'Telefone inválido.')
  assert.equal(mensagemDeErro({ message: 'violates check constraint "pedidos_check" Failing row contains...' }, 'genérica'), 'genérica')
  assert.equal(mensagemDeErro(null, 'genérica'), 'genérica')
})

test('validação do arquivo de arte', () => {
  const regras = { tamanhoMaximoMB: 1, tipos: ['application/pdf'] }
  assert.equal(validarArquivoArte(null, regras), null)
  assert.equal(validarArquivoArte({ size: 10, type: 'application/pdf' }, regras), null)
  assert.match(validarArquivoArte({ size: 2 * 1024 * 1024, type: 'application/pdf' }, regras), /1 MB/)
  assert.match(validarArquivoArte({ size: 10, type: 'application/zip' }, regras), /Formato/)
})

test('medidas do orçamento viram texto por parte', () => {
  const texto = textoDasMedidas({
    categoria: { rotulo: 'Tipo de veículo', valor: 'SUV' },
    extra: { rotulo: 'Modelo e ano', valor: ' Fiorino 2020 ' },
    partes: [
      { nome: 'Portas', tamanho: { nome: 'Porta inteira', largura: 110, altura: 60 } },
      { nome: 'Lateral', largura: '180', altura: '90cm' },
      { nome: 'Teto' },
    ],
    quantidade: { rotulo: 'Quantos veículos', valor: 3 },
  })
  assert.equal(texto, 'Tipo de veículo: SUV; Modelo e ano: Fiorino 2020; Portas: Porta inteira (110 × 60 cm); Lateral: 180 × 90 cm; Teto: a medir; Quantos veículos: 3')
  assert.equal(textoDasMedidas({}), '')
  assert.equal(textoTamanho({ largura: 10.5, altura: 14.8 }), '10,5 × 14,8 cm')
})

test('quantidade respeita mínimo e máximo do serviço', () => {
  const q = { minimo: 50, maximo: 1000 }
  assert.equal(quantidadeDoServico(50, q), true)
  assert.equal(quantidadeDoServico(1001, q), false)
  assert.equal(quantidadeDoServico(10.5, q), false)
  assert.equal(quantidadeDoServico('qualquer', null), true)
})

test('configuração do painel é limpa antes de salvar', () => {
  const c = limparConfigOrcamento({
    categorias: { rotulo: '', opcoes: [{ nome: 'SUV', icone: '<x>' }, { nome: '  ', icone: 'outro' }] },
    partes: [{ nome: 'Portas', icone: 'carro-porta', tamanhos: [{ nome: 'Grande', largura: '120,5', altura: 60 }, { nome: '', largura: 1, altura: 1 }] }],
    quantidade: { rotulo: '', opcoes: [500, 5, 20, 20], minimo: 10, maximo: 100 },
    extra: { rotulo: '', exemplo: 'x' },
  })
  assert.deepEqual(c.categorias, { rotulo: 'Tipo', opcoes: [{ nome: 'SUV', icone: 'outro' }] })
  assert.deepEqual(c.partes[0].tamanhos, [{ nome: 'Grande', largura: 120.5, altura: 60 }])
  assert.deepEqual(c.quantidade, { rotulo: 'Quantidade', opcoes: [20], minimo: 10, maximo: 100 })
  assert.equal(c.extra, undefined)
  assert.deepEqual(limparConfigOrcamento({}), { medidaLivre: true })
})

test('serviços padrão do orçamento passam na limpeza sem perder nada', () => {
  for (const [id, s] of Object.entries(orcamentoPadrao)) {
    const { medidaLivre, ...resto } = limparConfigOrcamento(s.orcamento)
    const { medidaLivre: _, ...original } = s.orcamento
    assert.deepEqual(resto, original, id)
  }
})

test('carrinho pelo WhatsApp lista os itens sem pedir dados do cliente', () => {
  const msg = mensagemCarrinho({
    itens: [{ nome: 'Adesivo', quantidade: 2, tamanho: '5 × 5 cm', acabamento: 'Brilho', arte: 'Tenho arte', arquivo: 'arte.pdf', precoUnitario: 10 }],
    subtotal: 20, precosDemonstrativos: true,
  })
  assert.match(msg, /pelo WhatsApp/)
  assert.match(msg, /1\. Adesivo — 2x/)
  assert.match(msg, /valores a confirmar/)
  assert.match(msg, /Vou enviar os arquivos/)
})
