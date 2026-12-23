const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export const dinheiro = (valor) => moeda.format(valor)

/** Minúsculas e sem acentos, para buscas. */
export const normalizarTexto = (texto) =>
  String(texto ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export const plural = (n, singular, pluralTexto = singular + 's') => `${n} ${n === 1 ? singular : pluralTexto}`
