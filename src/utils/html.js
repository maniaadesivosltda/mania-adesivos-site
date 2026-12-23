const mapa = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

/** Escapa texto antes de inserir em HTML (dados podem vir do banco no futuro). */
export const escaparHtml = (valor) => String(valor ?? '').replace(/[&<>"']/g, (c) => mapa[c])

/** Atalho para document.getElementById. */
export const porId = (id) => document.getElementById(id)
