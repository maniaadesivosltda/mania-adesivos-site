// Configuração inicial do formulário de orçamento, por serviço (ids de areas em src/dados/equipe.js).
// Vai para o banco pelo seed (areas.icone e areas.orcamento) e o administrador edita tudo no painel.
// Medidas em centímetros. Os tamanhos são referências comuns do mercado (demonstrativos): ajustar com a Mania.
//
// Formato de cada serviço:
//   icone: id de src/config/icones-orcamento.js
//   orcamento: {
//     categorias: { rotulo, opcoes: [{ nome, icone }] }          // ex.: tipo de veículo (opcional)
//     partes: [{ nome, icone, tamanhos: [{ nome, largura, altura }] }] // onde aplicar e tamanhos prontos
//     quantidade: { rotulo, opcoes: [números], minimo, maximo }  // opcional
//     extra: { rotulo, exemplo }                                 // campo livre a mais (opcional)
//     medidaLivre: true                                          // sem partes: um campo livre de medidas
//   }

const t = (nome, largura, altura) => ({ nome, largura, altura })

const VEICULOS = [
  { nome: 'Hatch', icone: 'veiculo-hatch' },
  { nome: 'Sedã', icone: 'veiculo-sedan' },
  { nome: 'SUV', icone: 'veiculo-suv' },
  { nome: 'Picape', icone: 'veiculo-picape' },
  { nome: 'Van / utilitário', icone: 'veiculo-van' },
  { nome: 'Caminhão', icone: 'veiculo-caminhao' },
  { nome: 'Moto', icone: 'veiculo-moto' },
]

export const orcamentoPadrao = {
  'plotagem-veiculos': {
    icone: 'plotagem',
    orcamento: {
      categorias: { rotulo: 'Tipo de veículo', opcoes: VEICULOS },
      partes: [
        { nome: 'Veículo inteiro (plotagem total)', icone: 'carro-inteiro', tamanhos: [] },
        { nome: 'Portas', icone: 'carro-porta', tamanhos: [t('Logo pequena', 30, 20), t('Logo média', 50, 30), t('Porta inteira', 110, 60)] },
        { nome: 'Lateral', icone: 'carro-lateral', tamanhos: [t('Faixa lateral', 200, 30), t('Lateral de carro', 400, 80), t('Lateral de van', 500, 150)] },
        { nome: 'Capô', icone: 'carro-capo', tamanhos: [t('Logo no capô', 50, 30), t('Capô inteiro', 140, 110)] },
        { nome: 'Frente / para-choque', icone: 'carro-frente', tamanhos: [t('Adesivo de para-choque', 29, 8), t('Frente inteira', 170, 60)] },
        { nome: 'Traseira', icone: 'carro-traseira', tamanhos: [t('Logo pequena', 30, 20), t('Tampa traseira', 120, 60), t('Portas traseiras de van', 150, 120)] },
        { nome: 'Vidro traseiro (perfurado)', icone: 'carro-vidro', tamanhos: [t('Vidro de hatch', 110, 45), t('Vidro de sedã', 120, 50), t('Vidros de van', 120, 80)] },
        { nome: 'Teto', icone: 'carro-teto', tamanhos: [t('Teto de carro', 140, 120), t('Teto de van', 300, 170)] },
      ],
      quantidade: { rotulo: 'Quantos veículos', opcoes: [1, 2, 3, 5, 10], minimo: 1, maximo: 200 },
      extra: { rotulo: 'Modelo e ano', exemplo: 'Ex.: Fiat Fiorino 2020, branca' },
    },
  },
  envelopamento: {
    icone: 'envelopamento',
    orcamento: {
      categorias: {
        rotulo: 'O que vai envelopar',
        opcoes: [...VEICULOS, { nome: 'Móvel', icone: 'movel' }, { nome: 'Eletrodoméstico', icone: 'eletrodomestico' }],
      },
      partes: [
        { nome: 'Envelopamento total', icone: 'carro-inteiro', tamanhos: [] },
        { nome: 'Capô', icone: 'carro-capo', tamanhos: [t('Capô inteiro', 140, 110)] },
        { nome: 'Teto', icone: 'carro-teto', tamanhos: [t('Teto de carro', 140, 120)] },
        { nome: 'Retrovisores', icone: 'carro-frente', tamanhos: [t('Par de retrovisores', 25, 15)] },
        { nome: 'Móvel', icone: 'movel', tamanhos: [t('Porta de armário', 60, 40), t('Bancada', 120, 60), t('Guarda-roupa (frente)', 180, 200)] },
        { nome: 'Eletrodoméstico', icone: 'eletrodomestico', tamanhos: [t('Frigobar', 85, 50), t('Geladeira simples', 150, 60), t('Geladeira duplex', 180, 70), t('Micro-ondas', 50, 30)] },
      ],
      extra: { rotulo: 'Modelo / cor desejada', exemplo: 'Ex.: Onix 2022, preto fosco' },
    },
  },
  'fachadas-sinalizacao': {
    icone: 'fachada',
    orcamento: {
      partes: [
        { nome: 'Fachada em lona', icone: 'fachada', tamanhos: [t('Pequena', 300, 80), t('Média', 400, 100), t('Grande', 600, 120)] },
        { nome: 'Letreiro (ACM)', icone: 'letreiro', tamanhos: [t('Pequeno', 300, 80), t('Grande', 500, 100)] },
        { nome: 'Placa', icone: 'placa', tamanhos: [t('Pequena', 60, 40), t('Média', 100, 60), t('Grande', 200, 100)] },
        { nome: 'Totem', icone: 'totem', tamanhos: [t('Baixo', 60, 180), t('Alto', 80, 220)] },
        { nome: 'Sinalização interna', icone: 'porta', tamanhos: [t('Placa de porta', 30, 10), t('Placa quadrada', 20, 20)] },
      ],
      quantidade: { rotulo: 'Quantidade de peças', opcoes: [1, 2, 5, 10], minimo: 1, maximo: 500 },
    },
  },
  vitrines: {
    icone: 'vitrine',
    orcamento: {
      partes: [
        { nome: 'Vitrine', icone: 'vitrine', tamanhos: [t('Vitrine média', 200, 200), t('Vitrine grande', 300, 250)] },
        { nome: 'Porta de vidro', icone: 'porta', tamanhos: [t('Porta padrão', 90, 210), t('Porta dupla', 180, 210)] },
        { nome: 'Janela', icone: 'vidro', tamanhos: [t('Janela padrão', 100, 100), t('Janela grande', 150, 120)] },
        { nome: 'Divisória (jateado)', icone: 'vidro', tamanhos: [t('Faixa jateada', 100, 30), t('Divisória inteira', 100, 200)] },
      ],
    },
  },
  'impressao-aplicacao': {
    icone: 'aplicacao',
    orcamento: {
      partes: [
        { nome: 'Parede', icone: 'parede', tamanhos: [t('Parede pequena', 200, 250), t('Parede grande', 300, 250)] },
        { nome: 'Vidro', icone: 'vidro', tamanhos: [t('Vidro padrão', 100, 100)] },
        { nome: 'Piso', icone: 'piso', tamanhos: [t('Adesivo de piso', 50, 50), t('Adesivo de piso grande', 100, 100)] },
        { nome: 'Porta', icone: 'porta', tamanhos: [t('Porta padrão', 80, 210)] },
        { nome: 'Outra superfície', icone: 'outro', tamanhos: [] },
      ],
    },
  },
  toldos: {
    icone: 'toldo',
    orcamento: {
      categorias: { rotulo: 'Tipo de toldo', opcoes: [{ nome: 'Fixo', icone: 'toldo' }, { nome: 'Retrátil', icone: 'toldo' }, { nome: 'Cortina', icone: 'vidro' }] },
      partes: [
        { nome: 'Frente', icone: 'toldo', tamanhos: [t('Pequeno', 150, 80), t('Médio', 200, 80), t('Grande', 300, 100), t('Extra', 400, 100)] },
        { nome: 'Laterais', icone: 'toldo', tamanhos: [t('Lateral padrão', 80, 80)] },
      ],
    },
  },
  interiores: {
    icone: 'quadro',
    orcamento: {
      partes: [
        { nome: 'Parede', icone: 'parede', tamanhos: [t('Parede pequena', 200, 250), t('Parede grande', 300, 250)] },
        { nome: 'Quadro', icone: 'quadro', tamanhos: [t('Pequeno', 30, 40), t('Médio', 40, 60), t('Grande', 60, 90)] },
        { nome: 'Painel', icone: 'roll-up', tamanhos: [t('Painel', 100, 200)] },
        { nome: 'Porta', icone: 'porta', tamanhos: [t('Porta padrão', 80, 210)] },
      ],
      quantidade: { rotulo: 'Quantidade', opcoes: [1, 2, 3, 5], minimo: 1, maximo: 100 },
    },
  },
  displays: {
    icone: 'bandeira',
    orcamento: {
      partes: [
        { nome: 'Banner', icone: 'roll-up', tamanhos: [t('Banner pequeno', 60, 80), t('Banner médio', 80, 120), t('Banner acadêmico', 90, 120), t('Banner grande', 100, 200)] },
        { nome: 'Roll-up', icone: 'roll-up', tamanhos: [t('Roll-up padrão', 80, 200), t('Roll-up largo', 100, 200)] },
        { nome: 'Wind banner', icone: 'wind-banner', tamanhos: [t('Wind banner 2 m', 70, 200), t('Wind banner 2,8 m', 70, 280)] },
        { nome: 'Bandeira', icone: 'bandeira', tamanhos: [t('Bandeira pequena', 90, 130), t('Bandeira grande', 130, 200)] },
        { nome: 'Display de chão', icone: 'totem', tamanhos: [t('Display', 60, 160)] },
      ],
      quantidade: { rotulo: 'Quantidade', opcoes: [1, 2, 5, 10, 20], minimo: 1, maximo: 500 },
    },
  },
  impressos: {
    icone: 'impressos',
    orcamento: {
      partes: [
        { nome: 'Cartão de visita', icone: 'impressos', tamanhos: [t('Padrão', 9, 5)] },
        { nome: 'Panfleto', icone: 'impressos', tamanhos: [t('A6', 10.5, 14.8), t('A5', 14.8, 21), t('A4', 21, 29.7)] },
        { nome: 'Folder', icone: 'impressos', tamanhos: [t('A4 com dobra', 21, 29.7)] },
        { nome: 'Etiqueta / adesivo', icone: 'impressos', tamanhos: [t('Redonda 3 cm', 3, 3), t('Quadrada 5 cm', 5, 5), t('Retangular', 10, 5)] },
      ],
      quantidade: { rotulo: 'Quantidade', opcoes: [100, 250, 500, 1000, 2500, 5000], minimo: 50, maximo: 100000 },
    },
  },
  'criacao-arte': {
    icone: 'criacao',
    orcamento: {
      partes: [
        { nome: 'Logotipo', icone: 'criacao', tamanhos: [] },
        { nome: 'Identidade visual completa', icone: 'projeto', tamanhos: [] },
        { nome: 'Arte para redes sociais', icone: 'quadro', tamanhos: [] },
        { nome: 'Arte para impresso', icone: 'impressos', tamanhos: [] },
        { nome: 'Arte para veículo ou fachada', icone: 'plotagem', tamanhos: [] },
      ],
    },
  },
  'projeto-personalizado': { icone: 'projeto', orcamento: { medidaLivre: true } },
}
