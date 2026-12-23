// Tela preta de carregamento (marcação e estilo no <head> do index.html, para aparecer antes do CSS do site).
// Sai quando o essencial carregou: fontes e a imagem do banner (no máximo LIMITE_MS de espera).
const LIMITE_MS = 2500
const SAIDA_MS = 450

const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

function essencialCarregado() {
  const banner = document.getElementById('destaqueImagem')
  const imagem = banner && !banner.complete ? banner.decode().catch(() => {}) : null
  return Promise.all([document.fonts?.ready, imagem])
}

/**
 * Tira a tela de carregamento.
 * @param {{ subir: boolean }} opcoes subir = sai para cima como cortina (quando a página vai se montar);
 *   senão some rápido.
 * @returns {Promise<void>} resolve quando a página já pode começar a animar (com a cortina na metade).
 */
export async function tirarSplash({ subir }) {
  const raiz = document.documentElement
  const splash = document.getElementById('splash')
  if (!splash || !raiz.classList.contains('carregando')) return
  await Promise.race([essencialCarregado(), esperar(LIMITE_MS)])
  splash.classList.add(subir ? 'subindo' : 'sumindo')
  setTimeout(() => {
    raiz.classList.remove('carregando')
    splash.remove()
  }, SAIDA_MS)
  if (subir) await esperar(SAIDA_MS / 2)
}
