// Formulário de orçamento: que medidas pedir para cada serviço (ids de src/dados/equipe.js, grupo "sob-medida").
// partes: o cliente marca as partes e informa largura × altura de cada uma (ou deixa "a medir").
// quantidade: lista de quantidades comuns. extra: campo livre a mais (ex.: modelo do veículo).
// Serviço sem entrada aqui: um campo livre de medidas.

export const SERVICO_OUTRO = 'outro'

export const medidasPorServico = {
  'plotagem-veiculos': {
    partes: ['Frente / capô', 'Traseira', 'Lateral esquerda', 'Lateral direita', 'Portas', 'Teto', 'Vidro traseiro'],
    extra: { rotulo: 'Veículo', exemplo: 'Ex.: Fiat Fiorino 2020, branca' },
  },
  envelopamento: {
    partes: ['Veículo inteiro', 'Capô', 'Teto', 'Retrovisores', 'Móvel', 'Eletrodoméstico'],
    extra: { rotulo: 'O que vai envelopar', exemplo: 'Ex.: Onix 2022 / geladeira duplex' },
  },
  'fachadas-sinalizacao': { partes: ['Fachada', 'Letreiro', 'Placa', 'Totem', 'Sinalização interna'] },
  vitrines: { partes: ['Vitrine', 'Porta de vidro', 'Janela', 'Divisória'] },
  'impressao-aplicacao': { partes: ['Parede', 'Vidro', 'Piso', 'Porta', 'Outra superfície'] },
  toldos: { partes: ['Frente', 'Lateral esquerda', 'Lateral direita'] },
  interiores: { partes: ['Parede', 'Quadro', 'Painel', 'Porta'] },
  displays: { partes: ['Bandeira', 'Wind banner', 'Display de chão', 'Roll-up'] },
  impressos: {
    quantidade: ['100', '250', '500', '1.000', '2.500', '5.000'],
    extra: { rotulo: 'Tipo e tamanho', exemplo: 'Ex.: cartão de visita 9 × 5 cm, frente e verso' },
  },
}

/** Referência do orçamento: só imagem e PDF (mais seguro e fácil de pré-visualizar). */
export const arquivoReferencia = {
  tamanhoMaximoMB: 25,
  tipos: ['application/pdf', 'image/png', 'image/jpeg'],
  extensoes: '.pdf,.png,.jpg,.jpeg',
}

/** Limite do texto de medidas (igual ao do banco). */
export const MEDIDAS_MAX = 600
