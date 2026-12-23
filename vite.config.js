import { defineConfig } from 'vite'
import { resolve } from 'node:path'

// BASE_PATH vem do GitHub Actions (actions/configure-pages):
// "/" num repositório usuario.github.io, "/nome-do-repo/" nos demais.
const base = process.env.BASE_PATH ? process.env.BASE_PATH.replace(/\/?$/, '/') : '/'

// Páginas do site (cada uma vira uma pasta com index.html no build).
const paginas = ['index.html', 'entrar/index.html', 'conta/index.html', 'criar-arte/index.html', 'privacidade/index.html', 'admin/index.html']

export default defineConfig({
  base,
  build: {
    rollupOptions: {
      input: Object.fromEntries(paginas.map((p) => [p.replace(/\/?index\.html$/, '') || 'inicio', resolve(import.meta.dirname, p)])),
    },
  },
  server: {
    port: 5173,
    fs: { deny: ['.env', '.env.*', '**/.git/**'] },
  },
})
