/** Caminho de um arquivo de public/, respeitando a base do GitHub Pages. */
export const urlPublica = (caminho) => import.meta.env.BASE_URL + caminho.replace(/^\//, '')
