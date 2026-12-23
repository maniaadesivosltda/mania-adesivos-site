// Dados da empresa usados em todo o site. Alterar só aqui.
// Itens marcados "a confirmar" vieram do mock e precisam de validação com a Mania (ver docs/ROADMAP.md).

export const loja = {
  nome: 'Mania Adesivos',
  slogan: 'Gráfica, adesivos e comunicação visual.',
  regiao: 'Contagem e região',

  // WhatsApp da loja (atendimento). Recebe pedidos, orçamentos e o botão flutuante.
  whatsapp: '5531973143425',

  endereco: {
    linha1: 'Av. Coronel Benjamim Guimarães, 967',
    linha2: 'Industrial, Contagem – MG',
  },
  // Ponto da loja no mapa (o mesmo do Google Maps). Usado no mapa do e-mail (scripts/gerar-mapa-email.js).
  coordenadas: { lat: -19.9740935, lng: -44.0340355 },
  // Entrega ainda não existe: os pedidos são retirados na loja. Ao começar as entregas, mudar para true
  // (libera a opção no checkout e tira o aviso de "em breve").
  entregaDisponivel: false,
  horario: 'Segunda a sexta-feira, das 9h às 18h',
  horarioCurto: 'Seg. a sex. — 9h às 18h',
  // Horário usado pelo aviso de "fora do horário" (fuso de Brasília). Dias: 0 = domingo … 6 = sábado.
  // Feriados ainda não entram na conta. Mudar aqui junto com os textos acima.
  // Aparece na janela de horários (clique em "Seg. a sex." no topo, no contato ou no rodapé).
  notaHorario: 'Às vezes ficamos abertos um pouco além do horário, conforme os compromissos da equipe. Se for vir no fim do dia, confirme antes pelo WhatsApp.',
  horarioAtendimento: {
    fuso: 'America/Sao_Paulo',
    dias: { 1: [9, 18], 2: [9, 18], 3: [9, 18], 4: [9, 18], 5: [9, 18] },
  },

  instagram: 'https://www.instagram.com/maniaadesivos/',
  instagramUsuario: '@maniaadesivos',
  mapa: 'https://www.google.com/maps/search/?api=1&query=Mania+Adesivos+Contagem&query_place_id=ChIJ06e8rxO-pgARlBBqektf1j4',

  // Convite "Avalie a Mania no Google" na tela de pedido concluído (o painel liga e desliga).
  avaliarGoogle: 'https://search.google.com/local/writereview?placeid=ChIJ06e8rxO-pgARlBBqektf1j4',

  // Impressão 3D: a Mania não imprime em 3D; o site leva o cliente ao catálogo da Quartzo Studio.
  // Lojas da Quartzo nos marketplaces (mesmos endereços do site da Quartzo; a Shopee ainda aponta para a página inicial).
  impressao3d: {
    nome: 'Quartzo Studio',
    url: 'https://quartzosite.github.io/#catalogo',
    mercadoLivre: 'https://lista.mercadolivre.com.br/_CustId_3845828391',
    shopee: 'https://shopee.com.br/',
  },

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
  // Arte do editor com "Outro" produto, levada para o formulário de orçamento (sessionStorage).
  orcamentoArte: 'mania-orcamento-arte',
}
