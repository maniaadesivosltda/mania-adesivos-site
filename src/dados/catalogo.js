// Catálogo base. É a fonte do seed do banco (npm run db:seed) e o catálogo
// usado quando o site roda sem banco (GitHub Pages).
// Preços, tamanhos e acabamentos são DEMONSTRATIVOS até a Mania definir os valores.
// Imagens: caminhos relativos a public/. Cada opção tem um "fator" que multiplica o preço base.

export const categorias = [
  { id: 'adesivos', nome: 'Adesivos', nomeLongo: 'Adesivos personalizados', imagem: 'img/produtos/adesivos.webp' },
  { id: 'rotulos', nome: 'Rótulos', nomeLongo: 'Rótulos e etiquetas', imagem: 'img/produtos/rotulos.webp' },
  { id: 'banners', nome: 'Banners', nomeLongo: 'Banners e faixas', imagem: 'img/produtos/banner.webp' },
  { id: 'placas', nome: 'Placas', nomeLongo: 'Placas e sinalização', imagem: 'img/produtos/placa.webp' },
  { id: 'impressao', nome: 'Impressão', nomeLongo: 'Impressão digital', imagem: 'img/produtos/vinil-impresso.webp' },
  { id: 'automotivo', nome: 'Automotivo', nomeLongo: 'Personalização automotiva', imagem: 'img/produtos/automotivo.webp' },
  { id: 'toldos', nome: 'Toldos', nomeLongo: 'Toldos e lonas', imagem: 'img/produtos/toldo.webp' },
]

export const produtos = [
  {
    id: 'adesivos-personalizados', categoria: 'adesivos', nome: 'Adesivos personalizados',
    descricao: 'Vinil com recorte no formato da sua arte, para marcas, brindes, embalagens e vitrines.',
    detalhes: ['Vinil adesivo com impressão em alta definição', 'Recorte eletrônico no contorno da arte', 'Para superfícies lisas, internas ou externas'],
    precoBase: 29.9, unidade: 'kit com 50 unidades', imagem: 'img/produtos/adesivos.webp', prazo: 'A combinar',
    tamanhos: [{ nome: '5 × 5 cm', fator: 1 }, { nome: '8 × 8 cm', fator: 1.6 }, { nome: '10 × 10 cm', fator: 2 }],
    acabamentos: [{ nome: 'Vinil brilho', fator: 1 }, { nome: 'Vinil fosco', fator: 1.12 }, { nome: 'Vinil laminado', fator: 1.3 }],
    tamanhoLivre: { minimo: 2, maximo: 100 }, // tamanho personalizado no editor (cm); preço a combinar
  },
  {
    id: 'rotulos-etiquetas', categoria: 'rotulos', nome: 'Rótulos e etiquetas',
    descricao: 'Identificação para potes, frascos, sacolas e caixas, no tamanho que o seu produto pede.',
    detalhes: ['Papel adesivo ou vinil', 'Ideal para alimentos, cosméticos e artesanato', 'Vinil indicado para contato com umidade'],
    precoBase: 39.9, unidade: 'kit com 100 unidades', imagem: 'img/produtos/rotulos.webp', prazo: 'A combinar',
    tamanhos: [{ nome: '4 × 4 cm', fator: 1 }, { nome: '5 × 7 cm', fator: 1.5 }, { nome: '8 × 10 cm', fator: 2 }],
    acabamentos: [{ nome: 'Papel adesivo', fator: 1 }, { nome: 'Vinil brilho', fator: 1.3 }, { nome: 'Vinil fosco', fator: 1.4 }],
    tamanhoLivre: { minimo: 2, maximo: 30 }, // tamanho personalizado no editor (cm); preço a combinar
  },
  {
    id: 'banner-personalizado', categoria: 'banners', nome: 'Banner personalizado',
    descricao: 'Divulgação em lona para fachadas, eventos, feiras e pontos de venda.',
    detalhes: ['Lona com impressão digital colorida', 'Acabamento com bastão e cordão ou ilhós', 'Resistente para uso interno e externo'],
    precoBase: 49.9, unidade: 'unidade', imagem: 'img/produtos/banner.webp', prazo: 'A combinar',
    tamanhos: [{ nome: '60 × 90 cm', fator: 1 }, { nome: '80 × 120 cm', fator: 1.5 }, { nome: '100 × 150 cm', fator: 2.2 }],
    acabamentos: [{ nome: 'Lona com bastão e cordão', fator: 1 }, { nome: 'Lona com ilhós', fator: 1.1 }],
    tamanhoLivre: { minimo: 30, maximo: 300 }, // tamanho personalizado no editor (cm); preço a combinar
  },
  {
    id: 'faixa-lona', categoria: 'banners', nome: 'Faixa em lona',
    descricao: 'Grande formato para inaugurações, promoções e comunicados de longe.',
    detalhes: ['Lona com impressão digital', 'Ilhós para fixação', 'Opção reforçada para áreas com vento'],
    precoBase: 59.9, unidade: 'unidade', imagem: 'img/produtos/faixa.webp', prazo: 'A combinar',
    tamanhos: [{ nome: '100 × 50 cm', fator: 1 }, { nome: '200 × 70 cm', fator: 2 }, { nome: '300 × 100 cm', fator: 3.8 }],
    acabamentos: [{ nome: 'Lona com ilhós', fator: 1 }, { nome: 'Lona reforçada', fator: 1.2 }],
    tamanhoLivre: { minimo: 50, maximo: 500 }, // tamanho personalizado no editor (cm); preço a combinar
  },
  {
    id: 'placa-personalizada', categoria: 'placas', nome: 'Placa personalizada',
    descricao: 'Sinalização e identificação para empresas, condomínios e comércios.',
    detalhes: ['PVC para uso interno ou ACM para mais durabilidade', 'Impressão ou adesivo aplicado', 'Furação para fixação sob consulta'],
    precoBase: 34.9, unidade: 'unidade', imagem: 'img/produtos/placa.webp', prazo: 'A combinar',
    tamanhos: [{ nome: '20 × 30 cm', fator: 1 }, { nome: '40 × 60 cm', fator: 2.2 }, { nome: '60 × 90 cm', fator: 4 }],
    acabamentos: [{ nome: 'PVC', fator: 1 }, { nome: 'ACM', fator: 1.8 }],
    tamanhoLivre: { minimo: 10, maximo: 200 }, // tamanho personalizado no editor (cm); preço a combinar
  },
  {
    id: 'vinil-impresso', categoria: 'impressao', nome: 'Vinil impresso',
    descricao: 'Impressão digital em vinil para decoração, vitrines, paredes e móveis.',
    detalhes: ['Vendido por metro quadrado', 'Laminação opcional para mais proteção', 'Aplicação sob orçamento'],
    precoBase: 54.9, unidade: 'unidade de 1 m²', imagem: 'img/produtos/vinil-impresso.webp', prazo: 'A combinar',
    tamanhos: [{ nome: '1 m²', fator: 1 }, { nome: '2 m²', fator: 2 }, { nome: '3 m²', fator: 3 }],
    acabamentos: [{ nome: 'Vinil brilho', fator: 1 }, { nome: 'Vinil fosco', fator: 1.15 }, { nome: 'Vinil com laminação', fator: 1.4 }],
    tamanhoLivre: { minimo: 10, maximo: 300 }, // tamanho personalizado no editor (cm); preço a combinar
  },
  {
    id: 'adesivo-automotivo', categoria: 'automotivo', nome: 'Adesivo automotivo',
    descricao: 'Faixas, frisos e detalhes em vinil para carros, motos e utilitários.',
    detalhes: ['Vinil próprio para uso externo', 'Recorte no desenho da arte', 'Aplicação na gráfica sob consulta'],
    precoBase: 24.9, unidade: 'kit', imagem: 'img/produtos/automotivo.webp', prazo: 'A combinar',
    tamanhos: [{ nome: 'Pequeno', fator: 1 }, { nome: 'Médio', fator: 1.6 }, { nome: 'Grande', fator: 2.5 }],
    acabamentos: [{ nome: 'Vinil brilho', fator: 1 }, { nome: 'Vinil fosco', fator: 1.15 }],
    tamanhoLivre: { minimo: 5, maximo: 200 }, // tamanho personalizado no editor (cm); preço a combinar
  },
  {
    id: 'lona-toldo', categoria: 'toldos', nome: 'Lona para toldo',
    descricao: 'Lona personalizada para renovar a fachada sem trocar a estrutura.',
    detalhes: ['Vendida por metro quadrado', 'Impressão da marca na lona', 'Instalação cobrada à parte'],
    precoBase: 89.9, unidade: 'unidade de 1 m²', imagem: 'img/produtos/toldo.webp', prazo: 'A combinar',
    tamanhos: [{ nome: '1 m²', fator: 1 }, { nome: '2 m²', fator: 2 }, { nome: '3 m²', fator: 3 }],
    acabamentos: [{ nome: 'Lona padrão', fator: 1 }, { nome: 'Lona reforçada', fator: 1.25 }],
    tamanhoLivre: { minimo: 50, maximo: 500 }, // tamanho personalizado no editor (cm); preço a combinar
  },
]

/** Opções de arte no pedido. */
/**
 * Origem da arte de cada item. "taxa" é cobrada uma vez por item do pedido (não por unidade).
 * Arte feita no editor do site: o cliente paga só o material e a taxa da plataforma (DEMONSTRATIVA).
 * "soEditor": opção que só o editor usa (não aparece na janela do produto).
 */
export const opcoesArte = [
  { nome: 'Tenho arte pronta (PDF vetorial)', taxa: 0 },
  { nome: 'Enviarei depois', taxa: 0 },
  { nome: 'Preciso de criação da arte', taxa: 0, observacao: 'valor da criação combinado com a equipe' },
  { nome: 'Criei no editor do site', taxa: 5, soEditor: true, observacao: 'taxa da plataforma' },
]

/** Serviços sob medida: sempre por orçamento. */
export const servicos = [
  { id: 'plotagem-veiculos', titulo: 'Plotagem de veículos', descricao: 'Envelopamento total ou parcial e identificação de frotas.', imagem: 'img/trabalhos/plotagem-veiculo.webp' },
  { id: 'fachadas-sinalizacao', titulo: 'Fachadas e sinalização', descricao: 'Letreiros, placas, vitrines e comunicação da sua loja.', imagem: 'img/trabalhos/fachada.webp' },
  { id: 'impressao-aplicacao', titulo: 'Impressão e aplicação', descricao: 'Grande formato com aplicação feita pela nossa equipe.', imagem: 'img/trabalhos/impressao-grande-formato.webp' },
  { id: 'toldos', titulo: 'Toldos', descricao: 'Lonas personalizadas e renovação de toldos.', imagem: 'img/produtos/toldo.webp' },
]

/** Portfólio: imagens ILUSTRATIVAS até a Mania enviar fotos reais. */
export const portfolio = [
  { titulo: 'Projetos automotivos', servico: 'Plotagem de veículos', imagem: 'img/trabalhos/plotagem-veiculo.webp' },
  { titulo: 'Comunicação de fachadas', servico: 'Fachadas e sinalização', imagem: 'img/trabalhos/fachada.webp' },
  { titulo: 'Impressão e acabamento', servico: 'Impressão e aplicação', imagem: 'img/trabalhos/impressao-grande-formato.webp' },
  { titulo: 'Adesivos recortados', servico: 'Projeto personalizado', imagem: 'img/trabalhos/adesivos-destaque.webp' },
  { titulo: 'Bandeiras e displays', servico: 'Projeto personalizado', imagem: 'img/trabalhos/bandeiras-display.webp' },
  { titulo: 'Aplicação de vinil', servico: 'Impressão e aplicação', imagem: 'img/trabalhos/aplicacao-vinil.webp' },
]

/** Banners rotativos do topo. "destino": id de categoria, "todos" ou "servicos". */
export const destaques = [
  {
    chamada: 'Gráfica & comunicação visual', titulo: 'Sua marca.', tituloDestaque: 'Em todo lugar.',
    texto: 'Adesivos, impressos e comunicação visual personalizados para sua empresa, seu veículo ou seu próximo projeto.',
    imagem: 'img/trabalhos/aplicacao-vinil.webp', botao: 'Comprar produtos', destino: 'todos',
  },
  {
    chamada: 'Adesivos personalizados', titulo: 'Cole sua ideia.', tituloDestaque: 'Deixe sua marca.',
    texto: 'Rótulos, etiquetas, adesivos e vinis. Escolha o produto, personalize e envie sua arte.',
    imagem: 'img/trabalhos/adesivos-destaque.webp', botao: 'Ver adesivos', destino: 'adesivos',
  },
  {
    chamada: 'Projetos sob medida', titulo: 'Transforme seu', tituloDestaque: 'espaço.',
    texto: 'Fachadas, placas, plotagem e aplicações para a sua empresa.',
    imagem: 'img/trabalhos/fachada.webp', botao: 'Ver serviços', destino: 'servicos',
  },
]

/** Orientações para o arquivo de arte (mostradas na personalização). */
export const orientacoesArte = [
  'PDF vetorial, com textos convertidos em curvas',
  'Cores em CMYK',
  'Imagens com 300 dpi no tamanho final',
  '2 mm de sangria e margem de segurança',
]
