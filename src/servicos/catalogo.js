// Acesso ao catálogo. Hoje lê os dados locais; quando o banco existir,
// só este arquivo muda (as telas continuam chamando as mesmas funções).
import { categorias, produtos, servicos, portfolio, destaques } from '../dados/catalogo.js'
import { normalizarTexto } from '../utils/formato.js'

export const listarCategorias = async () => categorias
export const listarProdutos = async () => produtos
export const listarServicos = async () => servicos
export const listarPortfolio = async () => portfolio
export const listarDestaques = async () => destaques

export const buscarProdutoLocal = (id) => produtos.find((p) => p.id === id)
export const buscarCategoriaLocal = (id) => categorias.find((c) => c.id === id)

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
