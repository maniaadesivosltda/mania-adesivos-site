// Catálogo local (fonte temporária, até o banco de dados existir).
// Preços, tamanhos e acabamentos vieram do mock e são DEMONSTRATIVOS.
// Imagens: caminhos relativos a public/ (resolvidos por utils/caminhos.js).
// Cada opção tem um "fator" que multiplica o preço base.

export const categorias = [
  { id: 'adesivos', nome: 'Adesivos', nomeLongo: 'Adesivos personalizados', imagem: 'img/produtos/adesivos.webp' },
  { id: 'rotulos', nome: 'Rótulos', nomeLongo: 'Rótulos e etiquetas', imagem: 'img/produtos/rotulos.webp' },
  { id: 'banners', nome: 'Banners', nomeLongo: 'Banners e faixas', imagem: 'img/produtos/banner.webp' },
  { id: 'placas', nome: 'Placas', nomeLongo: 'Placas e sinalização', imagem: 'img/produtos/placa.webp' },
  { id: 'impressao', nome: 'Impressão', nomeLongo: 'Impressão digital', imagem: 'img/produtos/vinil-impresso.webp' },
  { id: 'automotivo', nome: 'Automotivo', nomeLongo: 'Personalização automotiva', imagem: 'img/produtos/automotivo.webp' },
  { id: 'toldos', nome: 'Toldos', nomeLongo: 'Toldos', imagem: 'img/produtos/toldo.webp' },
]

export const produtos = [
  {
    id: 'adesivos-personalizados', categoria: 'adesivos', nome: 'Adesivos personalizados',
    descricao: 'Adesivos em vinil para marcas, embalagens e superfícies lisas.',
    precoBase: 29.9, unidade: 'kit com 50 unidades', imagem: 'img/produtos/adesivos.webp',
    tamanhos: [{ nome: '5 × 5 cm', fator: 1 }, { nome: '8 × 8 cm', fator: 1.6 }, { nome: '10 × 10 cm', fator: 2 }],
    acabamentos: [{ nome: 'Vinil brilho', fator: 1 }, { nome: 'Vinil fosco', fator: 1.12 }, { nome: 'Vinil laminado', fator: 1.3 }],
  },
  {
    id: 'rotulos-etiquetas', categoria: 'rotulos', nome: 'Rótulos e etiquetas',
    descricao: 'Identifique seus produtos com etiquetas feitas sob medida.',
    precoBase: 39.9, unidade: 'kit com 100 unidades', imagem: 'img/produtos/rotulos.webp',
    tamanhos: [{ nome: '4 × 4 cm', fator: 1 }, { nome: '5 × 7 cm', fator: 1.5 }, { nome: '8 × 10 cm', fator: 2 }],
    acabamentos: [{ nome: 'Papel adesivo', fator: 1 }, { nome: 'Vinil brilho', fator: 1.3 }, { nome: 'Vinil fosco', fator: 1.4 }],
  },
  {
    id: 'banner-personalizado', categoria: 'banners', nome: 'Banner personalizado',
    descricao: 'Para eventos, lojas, campanhas e divulgação.',
    precoBase: 49.9, unidade: 'unidade', imagem: 'img/produtos/banner.webp',
    tamanhos: [{ nome: '60 × 90 cm', fator: 1 }, { nome: '80 × 120 cm', fator: 1.5 }, { nome: '100 × 150 cm', fator: 2.2 }],
    acabamentos: [{ nome: 'Lona com bastão e cordão', fator: 1 }, { nome: 'Lona com ilhós', fator: 1.1 }],
  },
  {
    id: 'faixa-lona', categoria: 'banners', nome: 'Faixa em lona',
    descricao: 'Comunicação em grande formato para uso promocional.',
    precoBase: 59.9, unidade: 'unidade', imagem: 'img/produtos/faixa.webp',
    tamanhos: [{ nome: '100 × 50 cm', fator: 1 }, { nome: '200 × 70 cm', fator: 2 }, { nome: '300 × 100 cm', fator: 3.8 }],
    acabamentos: [{ nome: 'Lona com ilhós', fator: 1 }, { nome: 'Lona reforçada', fator: 1.2 }],
  },
  {
    id: 'placa-personalizada', categoria: 'placas', nome: 'Placa personalizada',
    descricao: 'Sinalização, identificação e comunicação comercial.',
    precoBase: 34.9, unidade: 'unidade', imagem: 'img/produtos/placa.webp',
    tamanhos: [{ nome: '20 × 30 cm', fator: 1 }, { nome: '40 × 60 cm', fator: 2.2 }, { nome: '60 × 90 cm', fator: 4 }],
    acabamentos: [{ nome: 'PVC', fator: 1 }, { nome: 'ACM', fator: 1.8 }],
  },
  {
    id: 'vinil-impresso', categoria: 'impressao', nome: 'Vinil impresso',
    descricao: 'Impressão digital para decoração, vitrines e outras aplicações.',
    precoBase: 54.9, unidade: 'unidade de 1 m²', imagem: 'img/produtos/vinil-impresso.webp',
    tamanhos: [{ nome: '1 m²', fator: 1 }, { nome: '2 m²', fator: 2 }, { nome: '3 m²', fator: 3 }],
    acabamentos: [{ nome: 'Vinil brilho', fator: 1 }, { nome: 'Vinil fosco', fator: 1.15 }, { nome: 'Vinil com laminação', fator: 1.4 }],
  },
  {
    id: 'adesivo-automotivo', categoria: 'automotivo', nome: 'Adesivo automotivo',
    descricao: 'Personalize detalhes do seu veículo com vinil decorativo.',
    precoBase: 24.9, unidade: 'kit', imagem: 'img/produtos/automotivo.webp',
    tamanhos: [{ nome: 'Pequeno', fator: 1 }, { nome: 'Médio', fator: 1.6 }, { nome: 'Grande', fator: 2.5 }],
    acabamentos: [{ nome: 'Vinil brilho', fator: 1 }, { nome: 'Vinil fosco', fator: 1.15 }],
  },
  {
    id: 'lona-toldo', categoria: 'toldos', nome: 'Lona para toldo',
    descricao: 'Material personalizado para renovação de toldos; instalação à parte.',
    precoBase: 89.9, unidade: 'unidade de 1 m²', imagem: 'img/produtos/toldo.webp',
    tamanhos: [{ nome: '1 m²', fator: 1 }, { nome: '2 m²', fator: 2 }, { nome: '3 m²', fator: 3 }],
    acabamentos: [{ nome: 'Lona padrão', fator: 1 }, { nome: 'Lona reforçada', fator: 1.25 }],
  },
]

/** Opções de arte no pedido. */
export const opcoesArte = ['Tenho arte pronta (PDF vetorial)', 'Enviarei depois', 'Preciso de criação da arte']

/** Serviços sob medida: sempre por orçamento no WhatsApp. */
export const servicos = [
  { titulo: 'Plotagem de veículos', descricao: 'Personalização integral ou parcial, identificação de veículos e frotas.', imagem: 'img/trabalhos/plotagem-veiculo.webp' },
  { titulo: 'Fachadas e sinalização', descricao: 'Placas, fachadas, identificação de vitrines e instalação.', imagem: 'img/trabalhos/fachada.webp' },
  { titulo: 'Impressão e aplicação', descricao: 'Projetos em grande formato, aplicações e produção sob medida.', imagem: 'img/trabalhos/impressao-grande-formato.webp' },
  { titulo: 'Toldos', descricao: 'Lonas personalizadas e renovação de toldos.', imagem: 'img/produtos/toldo.webp' },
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
    texto: 'Rótulos, etiquetas, adesivos e vinis. Escolha seu produto e personalize.',
    imagem: 'img/trabalhos/adesivos-destaque.webp', botao: 'Ver adesivos', destino: 'adesivos',
  },
  {
    chamada: 'Projetos sob medida', titulo: 'Transforme seu', tituloDestaque: 'espaço.',
    texto: 'Comunicação visual, fachadas, placas e aplicações para a sua empresa.',
    imagem: 'img/trabalhos/fachada.webp', botao: 'Ver serviços', destino: 'servicos',
  },
]
