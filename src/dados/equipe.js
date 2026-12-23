// Equipe da Mania e serviços da gráfica, com quem cuida de cada um.
// É a fonte do seed do banco (npm run db:seed) e dos dados usados sem banco (modo demonstração).
// Quem cuida de cada serviço pode ser trocado no painel do administrador (Encaminhamento).
// Fotos: caminhos relativos a public/.
import { orcamentoPadrao } from './orcamento.js'

export const funcionarios = [
  {
    id: 'neia', nome: 'Neia', cargo: 'Atendimento e criação', foto: 'img/equipe/neia.webp',
    apresentacao: 'Recebe o seu pedido, ajuda a escolher o material certo e cuida da arte para que tudo saia como você imaginou.',
  },
  {
    id: 'guilherme', nome: 'Guilherme', cargo: 'Produção e instalação', foto: 'img/equipe/guilherme.webp',
    apresentacao: 'Cuida da plotagem de veículos, das fachadas e das aplicações, do corte do vinil até a instalação no local.',
  },
]

/**
 * Serviços que a gráfica faz e quem cuida de cada um.
 * grupo "loja": produtos vendidos no site (ligados a uma categoria do catálogo).
 * grupo "sob-medida": serviços por orçamento (o nome aparece no formulário de orçamento).
 * responsavel: id de um funcionário, ou null para o administrador encaminhar à mão.
 * Os serviços sob medida recebem ícone e formulário de orçamento de src/dados/orcamento.js.
 */
const lista = [
  { id: 'adesivos', nome: 'Adesivos personalizados', grupo: 'loja', categoria: 'adesivos', responsavel: 'neia' },
  { id: 'rotulos', nome: 'Rótulos e etiquetas', grupo: 'loja', categoria: 'rotulos', responsavel: 'neia' },
  { id: 'banners', nome: 'Banners e faixas', grupo: 'loja', categoria: 'banners', responsavel: 'neia' },
  { id: 'impressao', nome: 'Impressão digital', grupo: 'loja', categoria: 'impressao', responsavel: 'neia' },
  { id: 'placas', nome: 'Placas e sinalização', grupo: 'loja', categoria: 'placas', responsavel: 'guilherme' },
  { id: 'automotivo', nome: 'Personalização automotiva', grupo: 'loja', categoria: 'automotivo', responsavel: 'guilherme' },
  { id: 'toldos-loja', nome: 'Toldos e lonas', grupo: 'loja', categoria: 'toldos', responsavel: 'guilherme' },

  { id: 'plotagem-veiculos', nome: 'Plotagem de veículos', grupo: 'sob-medida', responsavel: 'guilherme' },
  { id: 'envelopamento', nome: 'Envelopamento de carros, móveis e eletrodomésticos', grupo: 'sob-medida', responsavel: 'guilherme' },
  { id: 'fachadas-sinalizacao', nome: 'Fachadas e sinalização', grupo: 'sob-medida', responsavel: 'guilherme' },
  { id: 'vitrines', nome: 'Adesivação de vitrines e vidros', grupo: 'sob-medida', responsavel: 'guilherme' },
  { id: 'impressao-aplicacao', nome: 'Impressão e aplicação', grupo: 'sob-medida', responsavel: 'guilherme' },
  { id: 'toldos', nome: 'Toldos', grupo: 'sob-medida', responsavel: 'guilherme' },
  { id: 'interiores', nome: 'Comunicação visual de interiores (paredes, quadros)', grupo: 'sob-medida', responsavel: 'neia' },
  { id: 'displays', nome: 'Bandeiras, wind banners e displays', grupo: 'sob-medida', responsavel: 'neia' },
  { id: 'impressos', nome: 'Cartões, panfletos e impressos', grupo: 'sob-medida', responsavel: 'neia' },
  { id: 'criacao-arte', nome: 'Criação de arte e identidade visual', grupo: 'sob-medida', responsavel: 'neia' },
  { id: 'projeto-personalizado', nome: 'Projeto personalizado', grupo: 'sob-medida', responsavel: null },
]
export const areas = lista.map((a) => (a.grupo === 'sob-medida'
  ? { ...a, ativo: true, icone: 'outro', orcamento: {}, ...orcamentoPadrao[a.id] }
  : a))

/** Responsável por um orçamento (pelo nome do serviço) ou por um pedido (pela categoria do 1º produto). */
export function responsavelPorServico(listaAreas, servico) {
  return listaAreas.find((a) => a.grupo === 'sob-medida' && a.nome === servico)?.responsavel ?? null
}
export function responsavelPorCategoria(listaAreas, categoria) {
  return listaAreas.find((a) => a.grupo === 'loja' && a.categoria === categoria)?.responsavel ?? null
}
