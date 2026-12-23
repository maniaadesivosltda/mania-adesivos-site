// Dados da empresa usados em todo o site. Alterar só aqui.
// Itens marcados "a confirmar" vieram do mock e precisam de validação com a Mania (ver docs/ROADMAP.md).

export const loja = {
  nome: 'Mania Adesivos',
  slogan: 'Gráfica, adesivos e comunicação visual.',
  regiao: 'Contagem e região',

  // a confirmar: número comercial do WhatsApp
  whatsapp: '5531989054856',
  telefoneExibicao: '(31) 98905-4856',
  telefoneLink: 'tel:+5531989054856',

  endereco: {
    linha1: 'Av. Coronel Benjamim Guimarães, 967',
    linha2: 'Industrial, Contagem – MG',
  },
  horario: 'Segunda a sexta-feira, das 9h às 18h',
  horarioCurto: 'Seg. a sex. — 9h às 18h',
  // Horário usado pelo aviso de "fora do horário" (fuso de Brasília). Dias: 0 = domingo … 6 = sábado.
  // Feriados ainda não entram na conta. Mudar aqui junto com os textos acima.
  horarioAtendimento: {
    fuso: 'America/Sao_Paulo',
    dias: { 1: [9, 18], 2: [9, 18], 3: [9, 18], 4: [9, 18], 5: [9, 18] },
  },

  instagram: 'https://www.instagram.com/maniaadesivos/',
  instagramUsuario: '@maniaadesivos',
  mapa: 'https://www.google.com/maps/search/?api=1&query=Mania+Adesivos+Contagem&query_place_id=ChIJ06e8rxO-pgARlBBqektf1j4',

  // Referência pública copiada à mão; não atualiza sozinha.
  avaliacoesGoogle: { nota: 4.3, total: 12 },

  // Impressão 3D: a Mania não imprime em 3D; o site leva o cliente ao catálogo da Quartzo Studio.
  impressao3d: { nome: 'Quartzo Studio', url: 'https://quartzosite.github.io/#catalogo' },

  // Sem banco configurado, liga contas de teste guardadas no navegador (src/servicos/demo.js) para apresentar o site.
  modoDemonstracao: true,

  // Tempo de cada banner do topo antes de trocar sozinho.
  intervaloDestaquesMs: 6000,

  // Crédito de quem desenvolveu o site, no rodapé (aponta para a página do desenvolvedor).
  credito: { chamada: 'Gostou do site e quer um parecido?', nome: 'Fale com SrTob', url: 'https://srtob.github.io/' },

  // Enquanto os preços não forem definidos pela Mania, o site avisa que são demonstrativos.
  precosDemonstrativos: true,
}

/** Limites do envio de arte (validação no navegador). */
export const arquivoArte = {
  tamanhoMaximoMB: 25,
  tipos: ['application/pdf', 'image/svg+xml', 'image/png', 'image/jpeg', 'image/webp'],
  extensoes: '.pdf,.svg,.png,.jpg,.jpeg,.webp',
}

export const chavesArmazenamento = {
  carrinho: 'mania-carrinho-v1',
  // Produto que o visitante tentou favoritar antes de entrar: é salvo assim que ele volta logado.
  favoritoPendente: 'mania-favorito-pendente',
}
