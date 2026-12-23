# Arquitetura

Site estático (Vite + HTML/CSS/JavaScript, sem framework), publicado no GitHub Pages.
Banco de dados: Supabase. No desenvolvimento roda **local** (Docker); o site publicado ainda usa o catálogo local, sem banco.

## Pastas

| Caminho | Responsabilidade |
|---|---|
| `index.html` | Estrutura da página e conteúdo fixo (SEO: textos, endereço, dados estruturados). |
| `src/main.js` | Ponto de entrada: fontes, ícones, carrega o catálogo e liga os componentes. |
| `src/config/loja.js` | Dados da empresa (WhatsApp, endereço, links) e limites (arquivo de arte). |
| `src/dados/catalogo.js` | Catálogo local: **fonte única** dos produtos. Gera o `supabase/seed.sql` e serve de reserva sem banco. |
| `src/servicos/` | Regras e acesso a dados, sem DOM: `supabase` (cliente), `catalogo`, `pedidos` (pedido, orçamento, envio de arquivo), `precos`, `carrinho`, `whatsapp`, `arquivos`. |
| `src/componentes/` | Interface: um arquivo por parte da tela (vitrine, destaques, seções, cada janela) e `icones.js`. |
| `src/utils/` | Funções genéricas: formatação, escape de HTML, caminhos de `public/`, mensagens de erro. |
| `src/estilos/` | CSS. `tokens.css` concentra cores, fontes e medidas; `base.css` tem botões, campos e estados; os demais são por área. |
| `src/icones/sprite.svg` | Ícones (Lucide e Simple Icons), inseridos uma vez no `<body>` e usados com `<use href="#i-nome">`. |
| `public/img/` | Imagens: `marca/` (logo recortada, ícones, imagem de compartilhamento), `produtos/`, `trabalhos/` (ilustrativas). |
| `supabase/` | Configuração local (`config.jsonc`), migrações SQL e `seed.sql` (gerado). |
| `scripts/gerar-seed.js` | Gera o `seed.sql` a partir do catálogo local. |
| `testes/` | Testes das regras com `node:test`. |

## Banco (Supabase)

- **Tabelas:** `categorias`, `produtos`, `produto_opcoes`, `servicos`, `portfolio`, `destaques` (leitura pública dos ativos) e `pedidos`, `pedido_itens`, `orcamentos` (sem acesso direto do público).
- **Escrita só por funções:** `criar_pedido` e `criar_orcamento` (SECURITY DEFINER) validam os dados e **recalculam o preço no banco**; o valor enviado pelo navegador é ignorado. Erros de validação têm mensagens próprias; os demais viram texto genérico no site (`utils/erros.js`).
- **Arquivos:** bucket privado `artes` (25 MB; PDF, SVG, PNG, JPG, WEBP). O público só pode **enviar** para `entrada/<uuid>/<nome>`; não pode listar nem baixar.
- **Portas locais:** 5532x (API 55321, banco 55322, Studio 55323), para não colidir com outros projetos na máquina.
- **Sem variáveis de ambiente** (`VITE_SUPABASE_*`), o site usa o catálogo local e o pedido segue só pelo WhatsApp.

## Fluxos

- **Compra:** produto → personalização → carrinho (`localStorage`) → checkout → envio dos arquivos e registro do pedido (com banco) → tela de sucesso com o número e o botão do WhatsApp. Não há pagamento on-line.
- **Orçamento:** formulário → envio da referência e registro (com banco) → prévia da mensagem → WhatsApp.
- **Arquivos de arte:** validados no navegador (tipo e tamanho). Ficam em memória até o checkout; se a página for recarregada, só o nome continua no carrinho e o cliente anexa o arquivo no WhatsApp.

## Regras importantes

- O preço é sempre recalculado: no navegador (`servicos/carrinho.js`) e de novo no banco.
- Todo texto vindo de dados passa por `escaparHtml` antes de ir para o HTML.
- Os componentes recebem os dados de `carregarCatalogo()`; não leem `dados/catalogo.js` direto (exceto opções e orientações de arte, que são fixas).
- Imagens e arquivos de `public/` são referenciados por `urlPublica()`, que respeita o caminho do GitHub Pages (`BASE_PATH`).

## Limitações conhecidas

- Telefone, endereço e horário aparecem no `index.html` (para SEO) **e** em `src/config/loja.js` (para o WhatsApp). Ao mudar, alterar os dois.
- A URL do site está escrita em `index.html`, `public/robots.txt` e `public/sitemap.xml`. Mudar se o endereço mudar (ex.: domínio próprio).
- O banco local só existe neste PC. Ainda não há painel para a equipe ver pedidos: por enquanto, pelo Supabase Studio (http://127.0.0.1:55323).
- O `supabase-js` deixa o JavaScript do site com ~70 KB (gzip). Pode ser carregado sob demanda depois, se necessário.
