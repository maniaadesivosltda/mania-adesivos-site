# Arquitetura

Site estático (Vite + HTML/CSS/JavaScript, sem framework), publicado no GitHub Pages. Ainda sem banco de dados.

## Pastas

| Caminho | Responsabilidade |
|---|---|
| `index.html` | Estrutura da página e conteúdo fixo (SEO: textos, endereço, dados estruturados). |
| `src/main.js` | Ponto de entrada: carrega os dados e liga os componentes. |
| `src/config/loja.js` | Dados da empresa (WhatsApp, endereço, links) e limites (arquivo de arte). |
| `src/dados/catalogo.js` | Catálogo local: categorias, produtos, serviços, portfólio, banners. Fonte temporária. |
| `src/servicos/` | Regras de negócio e acesso a dados, sem DOM: `catalogo`, `precos`, `carrinho`, `whatsapp`, `arquivos`. |
| `src/componentes/` | Interface: um arquivo por parte da tela (vitrine, destaques, seções e cada janela). |
| `src/utils/` | Funções genéricas: formatação, escape de HTML, caminhos de `public/`. |
| `src/estilos/` | CSS. `tokens.css` concentra cores, fontes e medidas; os demais são por área. |
| `public/img/` | Imagens: `marca/` (logo), `produtos/`, `trabalhos/` (ilustrativas). |
| `testes/` | Testes das regras com `node:test` (sem dependências extras). |

## Fluxos

- **Compra:** produto → janela de personalização → carrinho (`localStorage`) → checkout → mensagem pronta no WhatsApp da loja. Não há pagamento on-line.
- **Orçamento:** formulário → prévia da mensagem → WhatsApp.
- **Arquivos de arte:** validados no navegador (tipo e tamanho); só o nome vai na mensagem, o cliente anexa o arquivo na conversa.

## Regras importantes

- O preço é sempre recalculado do catálogo (`servicos/carrinho.js`); o valor salvo no navegador é ignorado.
- Todo texto vindo de dados passa por `escaparHtml` antes de ir para o HTML.
- Os componentes só leem dados por `servicos/catalogo.js`: ao ligar o banco, só esse arquivo muda.
- Imagens e arquivos de `public/` são referenciados por `urlPublica()`, que respeita o caminho do GitHub Pages (`BASE_PATH`).

## Limitações conhecidas

- Telefone, endereço e horário aparecem no `index.html` (para SEO) **e** em `src/config/loja.js` (para o WhatsApp). Ao mudar, alterar os dois.
- A URL do site está escrita em `index.html`, `public/robots.txt` e `public/sitemap.xml`. Mudar se o endereço mudar (ex.: domínio próprio).
