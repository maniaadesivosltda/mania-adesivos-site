// Acesso ao catálogo. Com banco configurado, lê do Supabase; sem banco, usa src/dados/catalogo.js.
// As telas recebem sempre o mesmo formato, venha de onde vier.
import * as local from '../dados/catalogo.js'
import { comLimite } from '../utils/tempo.js'
import { normalizarTexto } from '../utils/formato.js'
import { supabase, bancoConfigurado } from './supabase.js'
import * as demo from './demo.js'
import { modoDemo } from './demo.js'

function deBanco({ categorias, produtos, opcoes, servicos, portfolio, destaques }) {
  const opcoesDe = (id, tipo) => opcoes
    .filter((o) => o.produto_id === id && o.tipo === tipo)
    .map((o) => ({ nome: o.nome, fator: Number(o.fator) }))
  return {
    categorias: categorias.map((c) => ({ id: c.id, nome: c.nome, nomeLongo: c.nome_longo, imagem: c.imagem })),
    produtos: produtos.map((p) => ({
      id: p.id, categoria: p.categoria_id, nome: p.nome, descricao: p.descricao, detalhes: p.detalhes ?? [],
      precoBase: Number(p.preco_base), unidade: p.unidade, imagem: p.imagem, prazo: p.prazo,
      tamanhos: opcoesDe(p.id, 'tamanho'), acabamentos: opcoesDe(p.id, 'acabamento'),
      noEditor: p.no_editor !== false, tamanhoLivre: p.tamanho_livre ?? null,
    })),
    servicos,
    portfolio,
    destaques: destaques.map((d) => ({ ...d, tituloDestaque: d.titulo_destaque })),
  }
}

async function lerBanco() {
  const consulta = (tabela, colunas = '*') => supabase.from(tabela).select(colunas).order('ordem')
  const respostas = await Promise.all([
    consulta('categorias'), consulta('produtos'), consulta('produto_opcoes'),
    consulta('servicos'), consulta('portfolio'), consulta('destaques'),
  ])
  const erro = respostas.find((r) => r.error)?.error
  if (erro) throw erro
  const [categorias, produtos, opcoes, servicos, portfolio, destaques] = respostas.map((r) => r.data)
  return deBanco({ categorias, produtos, opcoes, servicos, portfolio, destaques })
}

// Na demonstração, os ajustes feitos no painel (tamanhos, materiais) ficam no navegador.
const catalogoLocal = () => ({
  categorias: local.categorias, produtos: modoDemo ? demo.produtosAjustados(local.produtos) : local.produtos, servicos: local.servicos,
  portfolio: local.portfolio, destaques: local.destaques,
})

/** Carrega o catálogo completo. Se o banco falhar, cai no catálogo local e avisa no console. */
const LIMITE_BANCO_MS = 8000 // banco parado: usa o catálogo local em vez de travar a página

export async function carregarCatalogo() {
  if (!bancoConfigurado) return { ...catalogoLocal(), origem: 'local' }
  try {
    return { ...(await comLimite(lerBanco(), LIMITE_BANCO_MS, 'Banco sem resposta')), origem: 'banco' }
  } catch (erro) {
    console.warn('Banco indisponível; usando catálogo local.', erro?.message)
    return { ...catalogoLocal(), origem: 'local' }
  }
}

const ordenacoes = {
  relevancia: () => 0,
  menorPreco: (a, b) => a.precoBase - b.precoBase,
  maiorPreco: (a, b) => b.precoBase - a.precoBase,
  nome: (a, b) => a.nome.localeCompare(b.nome, 'pt-BR'),
}

/** Filtra por categoria ("todos" = sem filtro) e texto, e ordena. Não altera a lista original. */
export function filtrarProdutos(lista, { categoria = 'todos', busca = '', ordem = 'relevancia' } = {}) {
  const termo = normalizarTexto(busca.trim())
  return lista
    .filter((p) => categoria === 'todos' || p.categoria === categoria)
    .filter((p) => !termo || normalizarTexto(`${p.nome} ${p.categoria} ${p.descricao}`).includes(termo))
    .sort(ordenacoes[ordem] ?? ordenacoes.relevancia)
}
