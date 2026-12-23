# Roadmap

Legenda: [ ] pendente · [~] em andamento · [x] concluído e validado

## Etapa 0 — Base do projeto
- [x] Conta do GitHub exclusiva da Mania Adesivos (`maniaadesivosltda`), logada no `gh` desta máquina
- [x] Estrutura do site (Vite, sem framework), testes e documentação
- [x] Repositório `mania-adesivos-site` e publicação automática no GitHub Pages (no ar em 23/12/2026)
- [ ] Atualizar as actions do workflow para versões em Node 24 (hoje o GitHub avisa que as atuais usam Node 20, descontinuado)

## Etapa 1 — Site (versão 0.1.0, validada localmente)
- [x] Página inicial responsiva com a identidade da logo restaurada
- [x] Catálogo por categorias, com busca, filtros e ordenação
- [x] Personalização: tamanho, acabamento, quantidade e arte
- [x] Carrinho (salvo no navegador) e checkout enviado pelo WhatsApp
- [x] Orçamento personalizado pelo WhatsApp, com prévia da mensagem
- [x] Escolha de arquivo de arte com validação (o cliente anexa na conversa)
- [x] Portfólio, sobre, contato, mapa, Instagram e nota do Google
- [x] SEO básico: meta tags, Open Graph, dados estruturados, robots e sitemap

## Etapa 1.1 — Visual e banco local (versão 0.2.0, validada localmente)
- [x] Novo visual: logo sem distorção, fontes Saira e Inter, ícones e logos do WhatsApp, Instagram e Google
- [x] Textos de produto reescritos, com detalhes e orientações de arquivo
- [x] Supabase local com catálogo, pedidos, orçamentos e envio de arquivos
- [x] Pedido e orçamento registrados no banco, com número na mensagem do WhatsApp
- [ ] Publicar o novo visual no GitHub Pages (aguardando autorização)

## Etapa 2 — Conteúdo real (depende da Mania)
- [ ] Preços, tamanhos e acabamentos reais (hoje são do mock, marcados como demonstrativos)
- [ ] Confirmar categorias e produtos
- [ ] Confirmar o número comercial do WhatsApp
- [ ] Fotos reais para o portfólio e produtos
- [ ] Texto institucional "Sobre"

## Etapa 3 — Banco de dados e arquivos
- [x] Supabase local: produtos, pedidos e orçamentos
- [ ] Supabase na nuvem para o site publicado
- [ ] Cadastro e login de clientes
- [ ] Painel para a equipe ver pedidos e orçamentos (hoje pelo Supabase Studio local)
- [x] Envio do arquivo de arte no desenvolvimento (bucket local do Supabase)
- [ ] Envio do arquivo em produção: Google Drive da Mania via Supabase Edge Function
- [ ] Pagamento on-line (escolher gateway: Pix/cartão)

## Etapa 4 — "Crie sua arte"
- [ ] Editor no navegador (Fabric.js) com exportação em PDF vetorial
- [ ] Preço menor para quem envia a arte pronta (regra a definir)

## Expansões futuras (não iniciadas)
Painel administrativo · gestão de clientes e orçamentos · funcionários e permissões por função · ordens de serviço · aprovação de artes pelo cliente · etapas de produção · estoque e financeiro · agendamento de instalações · área do cliente · app.

## Informações a confirmar com o cliente
- Itens da Etapa 2
- Texto do PDF: manter como texto ou converter em curvas
- Tamanho máximo de arquivo (hoje 25 MB, em `src/config/loja.js`)
- Domínio próprio (ex.: maniaadesivos.com.br)
