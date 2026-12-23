# Mania Adesivos — site

Site da **Mania Adesivos**, gráfica de comunicação visual em Contagem – MG: catálogo, personalização de produtos, carrinho, pedidos e orçamentos pelo WhatsApp.

Publicado no GitHub Pages: https://maniaadesivosltda.github.io/mania-adesivos-site/

## Requisitos

- Node.js 24 ou superior (o mesmo usado na publicação)

## Comandos

```powershell
npm install        # instala as dependências
npm run dev        # site local em http://localhost:5173
npm test           # testes das regras (preço, carrinho, mensagens, arquivos)
npm run build      # gera a versão final em dist/
```

## Publicação

Cada push na branch `main` roda os testes, gera o site e publica no GitHub Pages (`.github/workflows/deploy.yml`).

## Documentação

- `CLAUDE.md` — regras de desenvolvimento e contexto do projeto
- `docs/ARCHITECTURE.md` — organização do código
- `docs/ROADMAP.md` — funcionalidades e pendências
- `docs/DECISIONS.md` — decisões técnicas
- `docs/CHANGELOG.md` — histórico de alterações
