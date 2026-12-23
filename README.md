# Mania Adesivos — site

Site da **Mania Adesivos**, gráfica de comunicação visual em Contagem – MG: catálogo, personalização de produtos, carrinho, pedidos e orçamentos pelo WhatsApp, conta do cliente e editor "Crie sua arte".

Publicado no GitHub Pages: https://maniaadesivosltda.github.io/mania-adesivos-site/

## Requisitos

- Node.js 24 ou superior (o mesmo usado na publicação)
- Docker Desktop (só para o banco local)

## Comandos

```powershell
npm install        # instala as dependências
npm run dev        # site local em http://localhost:5173
npm test           # testes das regras (preço, carrinho, mensagens, arquivos)
npm run build      # gera a versão final em dist/
```

## Banco local (Supabase)

```powershell
npm run db:start   # sobe o Supabase local (Docker); mostra as chaves locais
npm run db:seed    # recria o banco com as migrações e o catálogo de src/dados/catalogo.js
npm run db:stop    # desliga
```

Copie `.env.example` para `.env.local` e preencha com a URL e a chave `publishable` mostradas pelo `db:start`. Sem esse arquivo, o site usa o catálogo local e não registra pedidos.
Pedidos, orçamentos e arquivos podem ser vistos no Supabase Studio: http://127.0.0.1:55323
E-mails de teste (confirmação de cadastro, nova senha) chegam no Mailpit: http://127.0.0.1:55324
O login por CPF usa a Edge Function `supabase/functions/login-cpf`, servida pelo próprio `db:start`.
O `db:seed` recria o banco e as contas de teste locais (`supabase/contas-teste.sql`, dados fictícios):

| Conta | E-mail | Senha |
|---|---|---|
| Cliente | cliente@example.com | Cliente2026 |
| Administrador | admin@example.com | Admin2026 |

O painel da equipe fica em http://localhost:5173/admin/.

### Modo demonstração (site publicado)

Sem as variáveis `VITE_SUPABASE_*`, o site liga o modo demonstração: a página Entrar mostra os botões "Entrar como cliente" (cliente@demo.mania / cliente123) e "Entrar como equipe" (admin@demo.mania / admin123). Os dados ficam só no navegador. Para desligar, `modoDemonstracao: false` em `src/config/loja.js`.

Login com Google (opcional): criar um cliente OAuth na conta Google da Mania, colocar `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` em `supabase/.env` (fora do git) e ligar `auth.external.google.enabled` em `supabase/config.jsonc`.

## Publicação

Cada push na branch `main` roda os testes, gera o site e publica no GitHub Pages (`.github/workflows/deploy.yml`).

## Documentação

- `CLAUDE.md` — regras de desenvolvimento e contexto do projeto
- `docs/ARCHITECTURE.md` — organização do código
- `docs/ROADMAP.md` — funcionalidades e pendências
- `docs/DECISIONS.md` — decisões técnicas
- `docs/CHANGELOG.md` — histórico de alterações
- `docs/CREDITOS.md` — licenças de fontes, ícones e imagens
