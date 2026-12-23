# Contas de teste

Contas **fictícias**, só para testar. Não usar dados reais nem estas senhas em contas de verdade.

## Modo demonstração (build sem banco)

Desde a 0.8.3 o site publicado usa o banco oficial e estas contas **não valem lá**. Elas funcionam num build sem `.env` (ex.: `npx vite build` + `vite preview` sem as variáveis do Supabase). Os dados ficam só no navegador de quem testa (`src/servicos/demo.js`).

| Papel | E-mail | Senha | O que vê |
|---|---|---|---|
| Cliente | cliente@demo.mania | cliente123 | Minha conta, pedidos, artes; exporta só prévia com marca-d'água |
| Administrador | admin@demo.mania | admin123 | Painel completo (`/admin/`), incluindo Formulário de orçamento e Produtos do editor |
| Neia (atendimento e criação) | neia@demo.mania | neia123 | Painel da equipe e Minha fila |
| Guilherme (produção e instalação) | guilherme@demo.mania | guilherme123 | Painel da equipe e Minha fila |

## Banco local (`npm run dev` + `npm run db:start`)

http://localhost:5173/entrar/ — criadas por `supabase/contas-teste.sql`.

| Papel | E-mail | Senha |
|---|---|---|
| Cliente | cliente@example.com | Cliente2026 |
| Administrador | admin@example.com | Admin2026 |
| Neia | neia@example.com | Neia2026 |
| Guilherme | guilherme@example.com | Guilherme2026 |

Senhas acima = as do `npm run db:seed`. No banco local atual, as de administrador, Neia e Guilherme foram trocadas (23/12/2026) e estão em `senhas-locais.md`, na raiz do projeto e fora do git. Recriar o banco volta às da tabela.

Quando o banco for para produção, estas contas **não** devem ser criadas lá.
