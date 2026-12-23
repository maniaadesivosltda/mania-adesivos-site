# Mania Adesivos — guia de desenvolvimento

Documento principal do projeto. **Ler antes de qualquer tarefa** e atualizar ao fim de toda alteração relevante.
Detalhes ficam em `docs/` (ver "Documentação"); aqui fica só o essencial.

---

## 1. Contexto do projeto

- **Cliente:** Mania Adesivos, gráfica de adesivos. Instagram: https://www.instagram.com/maniaadesivos/
- **Objetivo:** site de divulgação, venda e captação de clientes, preparado para painel de gestão e app no futuro.
- **Referências:** mock HTML aprovado (`mania-adesivos-mock-v2.html`, fora do repositório) e o site zapgrafica.com.br.
- **Logo oficial:** `public/img/marca/logo-transparente.webp` (dragão vermelho, letras brancas inclinadas, fundo transparente; só para fundos escuros). Para fundo claro: `logo-claro.webp`. Original com fundo grafite: `logo.webp`.

### Estado atual (23/12/2026) — versão 0.8.3 (publicado, com banco na nuvem)

- **Site no ar** em https://maniaadesivosltda.github.io/mania-adesivos-site/, feito a partir do mock: catálogo, personalização, carrinho, checkout e orçamento pelo WhatsApp, portfólio, contato e SEO. Detalhes em `docs/ROADMAP.md`.
- **Stack:** Vite + HTML/CSS/JS sem framework. Organização em `docs/ARCHITECTURE.md`.
- **GitHub:** conta **`maniaadesivosltda`** (exclusiva da Mania), repositório `mania-adesivos-site`, publicado pelo GitHub Pages via Actions. **Não usar a conta pessoal `SrTob`** neste projeto (o `gh` guarda as duas; conferir com `gh auth status`).
- **Commits:** autor local configurado como "Mania Adesivos" com o e-mail noreply do GitHub da conta.
- **Conteúdo demonstrativo:** preços, produtos e imagens de portfólio vêm do mock. WhatsApp da loja: (31) 97314-3425 (`loja.whatsapp`); (31) 98905-4856 é da Neia; (31) 8927-1075 é do Guilherme.
- **Banco:** Supabase **local** (Docker, portas 5532x) para desenvolvimento e Supabase **na nuvem** (projeto `mania-adesivos`, ref `yqdzgyrgbhibhzflxpds`, São Paulo, plano grátis) já configurado, com e-mails pelo Gmail da Mania. O site publicado usa esse banco (secrets `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no GitHub Actions); `npm run dev:nuvem` testa o local ligado à nuvem. Artes em **PDF vetorial**; em produção, arquivos no Google Drive da Mania (planejado). Ver `docs/DECISIONS.md`.
- **Visual 0.2.0:** fontes Saira/Inter, ícones Lucide/Simple Icons (licenças em `docs/CREDITOS.md`).
- **Conta e editor 0.3.0 (só local):** login por e-mail ou CPF (Edge Function `login-cpf`), Google aguardando cliente OAuth da Mania; página Minha conta; editor "Crie sua arte" (Fabric.js → PDF vetorial) com taxa da plataforma demonstrativa. Referência de login: projeto Quartzo (`../Quartzo-grafica`).
- **Painel da equipe 0.4.0:** `/admin/` com permissões no banco e visual próprio (0.4.1), diferente de Minha conta. Contas de teste locais em `supabase/contas-teste.sql`.
- **Equipe 0.5.0:** Neia (atendimento e criação) e Guilherme (produção e instalação), com responsável por serviço, encaminhamento, Minha fila, depoimentos com aprovação, aviso de fora do horário e animações da home (biblioteca Motion, 0.5.1). Fonte: `src/dados/equipe.js`.
- **Tema 0.5.2:** claro (padrão) ou escuro, por variáveis CSS (`estilos/tokens.css`, `componentes/tema.js`). Cor nova sempre por variável.
- **Atendimento 0.6.0:** escolha site ou WhatsApp antes de pedir, orçamento com medidas por serviço, depoimento com foto, janela de horários, convite do Google ligado no painel (`configuracoes`) e faixa 3D da Quartzo.
- **Orçamento editável 0.6.1:** serviços, categorias, partes, tamanhos prontos e quantidade (mín./máx.) do formulário editados no painel (admin → Formulário de orçamento), com ícones próprios.
- **0.6.2:** carrinho com confirmação ao remover e prévia da arte; "Exibir preços no site" no painel (Pedidos); tamanho personalizado no banco (preço a combinar).
- **Editor estilo Corel 0.7.0 (só local):** fases 1 a 7 prontas (layout Corel, camadas, texto em curva, contorno de corte, caneta e nós, ajustes de imagem, conferência para impressão, modelos e simulação) e tela "Produtos do editor" no painel. Exportar exige login; cliente recebe prévia com marca-d'água, equipe os arquivos limpos. Pendências e módulos em `docs/EDITOR.md`. Backup do editor antigo: branch `backup/antes-editor-corel`.
- **Atendimento pelo site 0.8.0 (só local):** chat do pedido (cliente ↔ equipe), cartão do pedido detalhado (quem cuida, itens com foto), sininho de notificações, aba Configurações (foto, tema automático, e-mails, senha), aviso de retirada na loja (`loja.entregaDisponivel` = false) e e-mails da Mania gerados por `npm run emails`. Envio de e-mails de pedido e recuperação por WhatsApp: planejados (`docs/ROADMAP.md`).
- **0.8.2 (só local):** cadastro confirmado por código (30 s entre reenvios, 5 tentativas), acesso da equipe pelo painel (convite, senha definida pelo admin, histórico; Edge Function `equipe-acesso`) e e-mails de pedido com foto, vitrine e mapa da loja (OpenStreetMap). Senhas locais trocadas da equipe ficam em `senhas-locais.md` (fora do git).
- **0.8.3:** senha do administrador nas contas da equipe (segunda senha só do admin; a do funcionário não muda; Edge Function `login-equipe`). Na nuvem: admin = Gmail da Mania; Neia e Guilherme com logins provisórios `+neia` / `+guilherme` do mesmo Gmail.
- **Crédito no rodapé:** "Gostou do site e quer um parecido?" → `loja.credito` (pedido do desenvolvedor; não é crédito de IA).
- **Modo demonstração** (`src/servicos/demo.js`): só quando o build não tem o endereço do banco (ex.: build local sem `.env`). O site publicado usa o banco oficial; as contas demo não valem lá.
- **Publicação:** push na `main` publica; só com autorização do cliente.

Funcionalidades planejadas e pendências: `docs/ROADMAP.md`.

---

## 2. Regras de autoria (obrigatórias)

- Não inserir marcas-d'água, assinaturas, créditos ou publicidade do Claude Code ou da Anthropic.
- Não se identificar como autor, coautor ou desenvolvedor do projeto.
- **Commits sem `Co-Authored-By` do Claude** e sem linhas "Generated with Claude Code" em PRs.
- Nenhuma referência promocional à IA na interface, no código, na documentação ou nos PRs.
- Respeitar créditos e licenças exigidos por bibliotecas e recursos de terceiros (ex.: arquivos LICENSE, atribuições de fontes e imagens).

## 3. Documentação permanente

- Atualizar este arquivo e os documentos de `docs/` após cada alteração relevante.
- Registrar funcionalidades, pendências, decisões e problemas conhecidos no documento certo.
- Só marcar algo como concluído depois de implementado **e** validado.
- Texto objetivo, sem repetir informação entre documentos. Assunto extenso vira documento próprio em `docs/`.

## 4. Organização e arquitetura

- Separar interface, regras de negócio, acesso a dados e integrações externas.
- Uma funcionalidade = um módulo identificável. Arquivos pequenos e com uma responsabilidade.
- Separar páginas, componentes, serviços, modelos, utilitários, configurações, assets e testes.
- Reutilizar componentes e funções; evitar duplicação.
- Nomes claros e consistentes (pastas e arquivos em português, minúsculas, com hífen).
- Configurações, constantes e padrões visuais centralizados; nada de valores fixos espalhados.
- Sem abstrações desnecessárias, código morto, imports sem uso ou arquivos temporários.
- Respeitar a arquitetura existente; não impor estrutura incompatível.

## 5. Frontend e visual

- Cores, tipografia e espaçamentos centralizados (variáveis CSS). Identidade: preto, vermelho e branco da logo.
- Componentes reutilizáveis e consistência entre telas.
- Responsivo (celular primeiro) e acessível (contraste, rótulos, navegação por teclado, `alt` em imagens).
- Lógica de negócio fora dos arquivos de interface.
- Estados padronizados de carregando, sucesso, erro e vazio.

## 6. Segurança

- Nunca colocar senhas, tokens ou chaves no código. Usar `.env` (fora do git) e secrets do GitHub Actions.
- Manter arquivos sensíveis no `.gitignore` (`.env`, `.env.*` exceto `.env.example`).
- Validar dados do usuário no cliente **e** no banco (constraints e RLS, se for Supabase).
- Permissões verificadas no backend/banco, nunca só na interface.
- Sem dados sensíveis em logs ou mensagens de erro.
- Nunca desligar mecanismos de segurança para facilitar o desenvolvimento.
- Testes com dados fictícios.

## 7. Processo de trabalho

**Antes:** ler este arquivo → entender o pedido → identificar arquivos e módulos → ver o que pode ser afetado → definir a abordagem.

**Durante:** só o escopo pedido; preservar o que funciona; buscar a causa raiz; sem gambiarras sem justificativa; não mexer em arquivos não relacionados; não adicionar dependência sem necessidade.

**Depois:** revisar as alterações → rodar os testes e o build → verificar erros de compilação, lint e tipos → avaliar regressões → atualizar a documentação → resumo objetivo.

## 8. Git

- Commits em português, objetivos, uma mudança por commit, sem créditos do Claude.
- Verificar alterações locais antes de começar; nunca descartar alterações do usuário.
- Proibido sem autorização: force push, apagar branches, sobrescrever trabalho de terceiros, deploy em produção.
- Não versionar `node_modules/`, `dist/`, caches, credenciais ou arquivos gerados.

## 9. Comunicação

- Sempre em português do Brasil, de forma objetiva.
- Com várias opções: indicar a recomendada e o motivo em poucas palavras.
- Decisões técnicas simples: resolver sozinho, seguindo este documento.
- **Pedir autorização antes de:** mudanças de arquitetura, ações destrutivas, decisões com impacto em custo, segurança ou funcionalidades existentes.
- Não dizer que terminou quando há pendências.

## 10. Economia de contexto

- Este arquivo é a fonte central de contexto; não reanalisar o repositório inteiro a cada tarefa.
- Abrir só os arquivos ligados à tarefa atual.
- Não repetir investigações já registradas em `docs/`.

---

## Documentação

| Arquivo | Conteúdo | Situação |
|---|---|---|
| `CLAUDE.md` | Regras e contexto principal | criado |
| `README.md` | Apresentação, instalação e execução | criado |
| `docs/ARCHITECTURE.md` | Organização do código, fluxos e limitações | criado |
| `docs/ROADMAP.md` | Funcionalidades e pendências | criado |
| `docs/DECISIONS.md` | Decisões técnicas e propostas em aberto | criado |
| `docs/CHANGELOG.md` | Histórico de alterações | criado |
| `docs/CREDITOS.md` | Licenças de terceiros | criado |
| `docs/EDITOR.md` | Editor "Crie sua arte" (estilo Corel): módulos e pendências | criado |
| `docs/CONTAS-TESTE.md` | Contas fictícias de teste (site publicado e banco local) | criado |

## Comandos

`npm run dev` (local) · `npm run dev:nuvem` (local ligado ao banco da nuvem) · `npm test` (regras) · `npm run build` (gera `dist/`) · `npm run db:start` / `db:seed` / `db:stop` (banco local) · `npm run emails` (gera os e-mails). Push na `main` publica no GitHub Pages.
