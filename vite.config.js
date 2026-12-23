import { defineConfig } from 'vite'

// BASE_PATH vem do GitHub Actions (actions/configure-pages):
// "/" num repositório usuario.github.io, "/nome-do-repo/" nos demais.
const base = process.env.BASE_PATH ? process.env.BASE_PATH.replace(/\/?$/, '/') : '/'

export default defineConfig({
  base,
  server: {
    port: 5173,
    fs: { deny: ['.env', '.env.*', '**/.git/**'] },
  },
})
