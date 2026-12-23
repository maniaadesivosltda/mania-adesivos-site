// Ícones do formulário de orçamento, desenhados para o site (grade 24 × 24, traço como o Lucide).
// Viram o sprite "i-o-<id>" (spriteOrcamento) e o painel usa a lista para escolher o ícone de cada serviço, categoria e parte.
// Para criar um ícone, acrescente um item aqui.

/** Fill de destaque usado nos desenhos (a parte do veículo que recebe o adesivo). */
const D = 'fill="currentColor" fill-opacity=".28" stroke="none"'
// Rodas e base comuns às vistas laterais.
const RODAS = '<circle cx="6.5" cy="16.5" r="2"/><circle cx="17.5" cy="16.5" r="2"/>'

/** id → { nome, grupo, desenho } — desenho: conteúdo do <symbol> em grade 24 × 24. */
export const ICONES_ORCAMENTO = {
  // Serviços
  plotagem: { nome: 'Plotagem', grupo: 'Serviços', desenho: `<path d="M4.5 16.5H3a1 1 0 0 1-1-1V13c0-.5.3-.9.8-1L6 11l2.6-3.4A1.5 1.5 0 0 1 9.8 7h4.6c.5 0 .9.2 1.2.6L18 11l3.2.9c.5.1.8.5.8 1v2.6a1 1 0 0 1-1 1h-1.5M8.5 16.5h7"/>${RODAS}<path d="M9 11.5h6l-1.5 2.5H9z" ${D}/><path d="M6.5 11h11"/>` },
  envelopamento: { nome: 'Envelopamento (rolo de vinil)', grupo: 'Serviços', desenho: '<circle cx="7" cy="8" r="4"/><circle cx="7" cy="8" r="1.2"/><path d="M7 4h11a2 2 0 0 1 2 2v14l-2.5-1.5L15 20l-2.5-1.5L10 20V12"/><path d="M13 8h4M13 11h4M13 14h4" opacity=".6"/>' },
  fachada: { nome: 'Fachada / loja', grupo: 'Serviços', desenho: '<path d="M3 9l2-5h14l2 5"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 11.5V20h14v-8.5M10 20v-5h4v5"/><path d="M3 9a3 3 0 0 0 6 0" ' + D + '/><path d="M15 9a3 3 0 0 0 6 0" ' + D + '/>' },
  vitrine: { nome: 'Vitrine / vidro', grupo: 'Serviços', desenho: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M12 4v16M3 12h18"/><path d="M6 9l2-2M15 9l2-2M6 17l2-2" opacity=".6"/>' },
  aplicacao: { nome: 'Aplicação (espátula)', grupo: 'Serviços', desenho: '<path d="M13.5 3.5l7 7-3 3-7-7z" ' + D + '/><path d="M13.5 3.5l7 7-3 3-7-7z"/><path d="M12 9l-8.5 8.5a1.4 1.4 0 0 0 2 2L14 11"/><path d="M3 21h8" opacity=".6"/>' },
  toldo: { nome: 'Toldo', grupo: 'Serviços', desenho: '<path d="M3 5h18l-2 7H5z"/><path d="M9 5l-1 7M15 5l1 7"/><path d="M9 5h6l1 7H8z" ' + D + '/><path d="M5 12v8M19 12v8M3 20h18"/>' },
  quadro: { nome: 'Quadro / interiores', grupo: 'Serviços', desenho: '<path d="M9 5l3-3 3 3"/><rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 16l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.5"/>' },
  bandeira: { nome: 'Bandeira / wind banner', grupo: 'Serviços', desenho: '<path d="M6 22V3"/><path d="M6 4c3.5-1.5 6.5 2 12 0v9c-5.5 2-8.5-1.5-12 0" ' + D + '/><path d="M6 4c3.5-1.5 6.5 2 12 0v9c-5.5 2-8.5-1.5-12 0"/><path d="M4 22h4"/>' },
  impressos: { nome: 'Impressos / cartões', grupo: 'Serviços', desenho: '<rect x="7" y="4" width="14" height="10" rx="1.5"/><rect x="3" y="9" width="14" height="10" rx="1.5" fill="var(--cor-superficie, #fff)"/><path d="M6 13h6M6 16h4"/>' },
  criacao: { nome: 'Criação de arte', grupo: 'Serviços', desenho: '<path d="M12 3l6 8-6 10-6-10z" ' + D + '/><path d="M12 3l6 8-6 10-6-10z"/><circle cx="12" cy="12" r="1.6"/><path d="M12 3v7.4"/>' },
  projeto: { nome: 'Projeto especial', grupo: 'Serviços', desenho: '<path d="M11 3l1.9 4.6L17.5 9.5l-4.6 1.9L11 16l-1.9-4.6L4.5 9.5l4.6-1.9z" ' + D + '/><path d="M11 3l1.9 4.6L17.5 9.5l-4.6 1.9L11 16l-1.9-4.6L4.5 9.5l4.6-1.9z"/><path d="M18.5 15l.8 1.8 1.7.7-1.7.7-.8 1.8-.8-1.8-1.7-.7 1.7-.7z"/>' },
  outro: { nome: 'Outro', grupo: 'Serviços', desenho: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>' },

  // Partes do veículo (a parte destacada é a que recebe o adesivo)
  'carro-inteiro': { nome: 'Veículo inteiro', grupo: 'Partes do veículo', desenho: `<path d="M4.5 16.5H3a1 1 0 0 1-1-1V13c0-.5.3-.9.8-1L6 11l2.6-3.4A1.5 1.5 0 0 1 9.8 7h4.6c.5 0 .9.2 1.2.6L18 11l3.2.9c.5.1.8.5.8 1v2.6a1 1 0 0 1-1 1h-1.5h-15z" ${D}/><path d="M4.5 16.5H3a1 1 0 0 1-1-1V13c0-.5.3-.9.8-1L6 11l2.6-3.4A1.5 1.5 0 0 1 9.8 7h4.6c.5 0 .9.2 1.2.6L18 11l3.2.9c.5.1.8.5.8 1v2.6a1 1 0 0 1-1 1h-1.5M8.5 16.5h7"/>${RODAS}` },
  'carro-lateral': { nome: 'Lateral', grupo: 'Partes do veículo', desenho: `<path d="M2.5 12.2L6 11h12l3.5 1v3.5H2.5z" ${D}/><path d="M4.5 16.5H3a1 1 0 0 1-1-1V13c0-.5.3-.9.8-1L6 11l2.6-3.4A1.5 1.5 0 0 1 9.8 7h4.6c.5 0 .9.2 1.2.6L18 11l3.2.9c.5.1.8.5.8 1v2.6a1 1 0 0 1-1 1h-1.5M8.5 16.5h7"/>${RODAS}<path d="M12 7v9" opacity=".6"/>` },
  'carro-frente': { nome: 'Frente', grupo: 'Partes do veículo', desenho: '<path d="M4 18v-6l2-5a1.6 1.6 0 0 1 1.5-1h9a1.6 1.6 0 0 1 1.5 1l2 5v6z"/><path d="M4 12h16v6H4z" ' + D + '/><path d="M6.6 11l1.2-3h8.4l1.2 3z"/><circle cx="7" cy="14.5" r="1"/><circle cx="17" cy="14.5" r="1"/><path d="M10 15h4M5 18v2h3v-2M16 18v2h3v-2"/>' },
  'carro-traseira': { nome: 'Traseira', grupo: 'Partes do veículo', desenho: '<path d="M4 18v-6l2-5a1.6 1.6 0 0 1 1.5-1h9a1.6 1.6 0 0 1 1.5 1l2 5v6z"/><path d="M4 12h16v6H4z" ' + D + '/><path d="M6.6 11l1.2-3h8.4l1.2 3z"/><path d="M5.5 13.5h3v1.8h-3zM15.5 13.5h3v1.8h-3zM10 15h4v2h-4zM5 18v2h3v-2M16 18v2h3v-2"/>' },
  'carro-vidro': { nome: 'Vidro traseiro', grupo: 'Partes do veículo', desenho: '<path d="M4 18v-6l2-5a1.6 1.6 0 0 1 1.5-1h9a1.6 1.6 0 0 1 1.5 1l2 5v6z"/><path d="M6.6 11l1.2-3h8.4l1.2 3z" ' + D + '/><path d="M6.6 11l1.2-3h8.4l1.2 3z"/><path d="M5.5 13.5h3v1.8h-3zM15.5 13.5h3v1.8h-3zM5 18v2h3v-2M16 18v2h3v-2"/>' },
  'carro-capo': { nome: 'Capô', grupo: 'Partes do veículo', desenho: '<path d="M5 7.5a3.5 3.5 0 0 1 3.5-3.5h7A3.5 3.5 0 0 1 19 7.5V9H5z" ' + D + '/><rect x="5" y="3" width="14" height="18" rx="3.5"/><path d="M5 9h14M6.5 10.5L8 9M17.5 10.5L16 9M7 16.5h10" /><path d="M7 11h10v5H7z" opacity=".5"/>' },
  'carro-teto': { nome: 'Teto', grupo: 'Partes do veículo', desenho: '<rect x="5" y="3" width="14" height="18" rx="3.5"/><path d="M7 10.5h10v5H7z" ' + D + '/><path d="M7 10.5h10v5H7zM5 9h14M5 17h14" />' },
  'carro-porta': { nome: 'Portas', grupo: 'Partes do veículo', desenho: '<path d="M5 21V10l5-7h9v18z" ' + D + '/><path d="M5 21V10l5-7h9v18z"/><path d="M7.5 10.5l3.5-5h6v5z" fill="var(--cor-superficie, #fff)"/><path d="M14 14h2.5"/>' },

  // Tipos de veículo
  'veiculo-hatch': { nome: 'Hatch', grupo: 'Tipos de veículo', desenho: `<path d="M4.5 16.5H3a1 1 0 0 1-1-1v-3l4-1.5 2.5-3.5c.3-.3.7-.5 1.1-.5h6.2c.4 0 .8.2 1 .6L20.5 11l1.2.6c.2.1.3.3.3.5v3.4a1 1 0 0 1-1 1h-1.5M8.5 16.5h7"/>${RODAS}` },
  'veiculo-sedan': { nome: 'Sedã', grupo: 'Tipos de veículo', desenho: `<path d="M4.5 16.5H3a1 1 0 0 1-1-1V13l4-1.5 3-3.8c.3-.4.7-.7 1.2-.7h4.6c.5 0 1 .2 1.3.6L19 11.5h2a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1.5M8.5 16.5h7"/>${RODAS}` },
  'veiculo-suv': { nome: 'SUV', grupo: 'Tipos de veículo', desenho: `<path d="M4.5 16.5H3a1 1 0 0 1-1-1V12l2-.8L5.6 6.6c.2-.4.5-.6.9-.6h11c.4 0 .8.3.9.7L20 11l1.4.6c.4.2.6.5.6.9v3a1 1 0 0 1-1 1h-1.5M8.5 16.5h7"/>${RODAS}<path d="M5 11h15" opacity=".6"/>` },
  'veiculo-picape': { nome: 'Picape', grupo: 'Tipos de veículo', desenho: `<path d="M4.5 16.5H3a1 1 0 0 1-1-1V11h10V7.5c0-.3.2-.5.5-.5H16c.3 0 .6.2.8.4L19.5 11h1.5a1 1 0 0 1 1 1v3.5a1 1 0 0 1-1 1h-1.5M8.5 16.5h7"/>${RODAS}<path d="M12 11h7" opacity=".6"/>` },
  'veiculo-van': { nome: 'Van / utilitário', grupo: 'Tipos de veículo', desenho: `<path d="M4.5 16.5H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h12.5c.3 0 .6.1.8.4L20 10l1.4.5c.4.2.6.5.6.9v4.1a1 1 0 0 1-1 1h-1.5M8.5 16.5h7"/>${RODAS}<path d="M15 5.5V10h5" opacity=".6"/>` },
  'veiculo-caminhao': { nome: 'Caminhão', grupo: 'Tipos de veículo', desenho: `<path d="M4.5 16.5H3a1 1 0 0 1-1-1V4h12v12.5M14 8h4l3.5 4.5c.3.3.5.7.5 1.1v1.9a1 1 0 0 1-1 1h-1.5M8.5 16.5h7"/>${RODAS}` },
  'veiculo-moto': { nome: 'Moto', grupo: 'Tipos de veículo', desenho: '<circle cx="5" cy="16" r="3"/><circle cx="19" cy="16" r="3"/><path d="M5 16l4-6h5l5 6M9 10L8 8H6M14 10l2-3h2.5"/>' },

  // Superfícies e peças
  parede: { nome: 'Parede', grupo: 'Superfícies', desenho: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19"/>' },
  vidro: { nome: 'Vidro / janela', grupo: 'Superfícies', desenho: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M8.5 10l3.5-3.5M8.5 14.5l7-7" opacity=".6"/>' },
  piso: { nome: 'Piso', grupo: 'Superfícies', desenho: '<path d="M2 20l4-12h12l4 12z"/><path d="M9 8l-2 12M15 8l2 12M4.6 12.5h14.8"/>' },
  porta: { nome: 'Porta', grupo: 'Superfícies', desenho: '<path d="M6 21V3h12v18M4 21h16"/><circle cx="15" cy="12.5" r="1"/>' },
  placa: { nome: 'Placa', grupo: 'Superfícies', desenho: '<rect x="3" y="4" width="18" height="11" rx="1.5"/><path d="M12 15v6M8 21h8M7 8.5h10M7 11.5h6"/>' },
  letreiro: { nome: 'Letreiro', grupo: 'Superfícies', desenho: '<rect x="2" y="6" width="20" height="10" rx="1.5"/><path d="M5.5 13.5l1.5-5 1.5 5M6 12h2M11 8.5v5h2.5M16 8.5v5M16 8.5h2.5M16 11h2"/><path d="M6 16v3M18 16v3"/>' },
  totem: { nome: 'Totem', grupo: 'Superfícies', desenho: '<rect x="8" y="2" width="8" height="16" rx="1"/><path d="M12 18v4M7 22h10M10.5 6h3M10.5 9h3"/>' },
  'wind-banner': { nome: 'Wind banner', grupo: 'Superfícies', desenho: '<path d="M8 22V3c5 0 9 4 9 11 0 3-2 5-5 6.5"/><path d="M8 3c5 0 9 4 9 11 0 3-2 5-5 6.5L8 22z" ' + D + '/><path d="M5 22h6"/>' },
  'roll-up': { nome: 'Roll-up / display', grupo: 'Superfícies', desenho: '<rect x="7" y="3" width="10" height="16" rx="1"/><path d="M5 21h14M7 19v2M17 19v2M9.5 7h5M9.5 10h5"/>' },
  movel: { nome: 'Móvel', grupo: 'Superfícies', desenho: '<rect x="4" y="3" width="16" height="15" rx="1.5"/><path d="M12 3v15M10 9.5v2M14 9.5v2M6 18v3M18 18v3"/>' },
  eletrodomestico: { nome: 'Eletrodoméstico', grupo: 'Superfícies', desenho: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M6 9h12M9 5v2M9 12v3"/>' },
}

/** Ícone usado quando o serviço ou a parte não tem um definido. */
export const ICONE_PADRAO = 'outro'

/** Sprite com todos os ícones (inserido junto com o sprite da interface). */
export const spriteOrcamento = () => `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="display:none">${Object.entries(ICONES_ORCAMENTO)
  .map(([id, i]) => `<symbol id="i-o-${id}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${i.desenho}</symbol>`).join('')}</svg>`
