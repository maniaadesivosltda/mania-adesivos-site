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
- [x] Portfólio, sobre, contato, mapa e Instagram (a nota do Google saiu em 0.6.0; virou convite no fim do pedido)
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
- [x] WhatsApp da loja (31) 97314-3425; (31) 98905-4856 é da Neia; (31) 8927-1075 é do Guilherme
- [ ] Link da loja da Quartzo na Shopee (hoje vai para a página inicial da Shopee)
- [ ] Rodar no banco da nuvem a migração `20261226120000_configuracoes_foto_depoimento.sql` quando o Supabase for para produção
- [ ] Fotos reais para o portfólio e produtos
- [ ] Texto institucional "Sobre"

## Etapa 3 — Banco de dados e arquivos
- [x] Supabase local: produtos, pedidos e orçamentos
- [ ] Supabase na nuvem para o site publicado (até lá, o site publicado roda em modo demonstração)
- [x] Cadastro e login de clientes por e-mail e CPF (local)
- [ ] Login com Google (precisa do cliente OAuth da conta Google da Mania)
- [x] Painel da equipe: pedidos, orçamentos, clientes e status (local e demonstração)
- [ ] Painel: dar papéis pela interface, baixar arquivos das artes, observações internas
- [x] Envio do arquivo de arte no desenvolvimento (bucket local do Supabase)
- [ ] Envio do arquivo em produção: Google Drive da Mania via Supabase Edge Function
- [ ] Pagamento on-line (escolher gateway: Pix/cartão)

## Etapa 3.1 — Conta do cliente (versão 0.3.0, validada localmente)
- [x] Página Entrar: e-mail ou CPF, cadastro, confirmação por e-mail, esqueci a senha
- [x] Minha conta: pedidos, orçamentos, minhas artes, favoritos, endereços e meus dados
- [x] Checkout preenchido com os dados da conta; favoritos na vitrine
- [x] E-mails de confirmação e senha em português (local)
- [ ] Cupons e carteira de créditos (existem no Quartzo; não implementados)
- [ ] Revisão dos Termos e da Privacidade pela Mania (`privacidade/`)
- [x] Manter conectado, continuar como visitante e termos em janela no cadastro

## Imagens a produzir
- [x] Logo para fundo claro (`logo-claro.webp`, usada no login do celular); o site segue com a logo oficial nos fundos escuros
- [x] Ilustrações dos produtos e do portfólio, imagem do login, chamada "Crie sua arte", compartilhamento e ícones (enviadas pelo cliente em 23/12/2026)
- [ ] Trocar as ilustrações por fotos reais de trabalhos da Mania, quando houver

## Etapa 4 — "Crie sua arte" (versão 0.3.0, validada localmente)
- [x] Editor no navegador (Fabric.js): texto, formas, imagens, cores, fontes, desfazer
- [x] PDF vetorial no tamanho final com sangria e fontes embutidas
- [x] Salvar na conta, reabrir e adicionar ao carrinho com a taxa da plataforma
- [ ] Definir a taxa real e se o texto vai em curvas
- [ ] Modelos prontos por produto (opcional)

## Etapa 5 — Equipe, encaminhamento e depoimentos (versão 0.5.0)
- [x] Fichas da Neia e do Guilherme, com foto, na página inicial e no painel
- [x] Responsável por serviço e encaminhamento automático de pedidos e orçamentos
- [x] Formulário de orçamento editável no painel: serviços, categorias, partes com tamanhos prontos e quantidade (mín./máx.), com ícones próprios
- [x] Minha fila de cada funcionário, funil por responsável e repasse entre colegas
- [x] Depoimentos com aprovação do administrador
- [x] Aviso de fora do horário com o dia e a hora de volta
- [x] Animações da página inicial (tela de carregamento, montagem em slides, revelar ao rolar, banners)
- [x] Tema claro (padrão) e escuro
- [ ] Confirmar com a Mania a divisão de serviços entre Neia e Guilherme
- [ ] Feriados no horário de atendimento
- [ ] Tela para cadastrar ou editar funcionários (hoje pelo seed/Studio)

## Atendimento pelo site (0.8.0, validado localmente)
- [x] Chat entre cliente e equipe em cada pedido e orçamento (Minha conta e painel), com "lida"
- [x] Pedido em destaque quando pede atenção (mensagem nova, pronto para retirar); selos de mensagem e observação no painel
- [x] Detalhe do pedido: quem cuida (foto e cargo, pelo tipo de serviço), itens com foto do produto e todos os dados, observação e total
- [x] Sininho de notificações (status e mensagens) e aba Configurações (foto de perfil, tema claro/escuro/automático, e-mails que recebe, trocar senha)
- [x] Aviso de retirada na loja em Endereços e entrega desativada no checkout (`loja.entregaDisponivel`)
- [x] Listas suspensas, caixas de marcar, seletores de arquivo, cor e faixa com o visual do site
- [x] E-mails da conta com a identidade da Mania (gerados por `npm run emails`)
- [x] Confirmação do cadastro por código (reenvio a cada 30 s, 5 tentativas) (0.8.2, local)
- [x] Acesso da equipe pelo painel: convite por e-mail, senha definida pelo administrador, remoção e histórico (0.8.2, local)
- [x] E-mails de pedido com foto grande, "Confira mais produtos" e mapa da loja (modelos; 0.8.2)
- [ ] Em produção: pôr o endereço do site publicado (`…/entrar/`) nas URLs permitidas do Supabase (Authentication → URL Configuration), senão o link do convite não volta para o site; publicar `equipe-acesso` (`supabase functions deploy`)
- [ ] Envio automático dos e-mails de pedido (recebido, andamento, pronto, mensagem nova, promoção), respeitando as preferências: precisa de um serviço de envio (ex.: Resend) e de uma Edge Function; modelos já em `supabase/templates/pedidos/`
- [ ] Em produção: copiar os e-mails da conta no painel do Supabase e ligar um SMTP próprio (o padrão do Supabase envia poucos por hora)
- [ ] Recuperação de senha por WhatsApp: código enviado pela extensão do WhatsApp da Mania (futura). Não haverá verificação por SMS
- [ ] Entregas (logística e taxa) → ligar `loja.entregaDisponivel`
- [ ] Ligar o Realtime do Supabase em produção (no local fica desligado para economizar memória)

## Expansões futuras (não iniciadas)
Painel administrativo · gestão de clientes e orçamentos · funcionários e permissões por função · ordens de serviço · aprovação de artes pelo cliente · etapas de produção · estoque e financeiro · agendamento de instalações · área do cliente · app.

## Informações a confirmar com o cliente
- Itens da Etapa 2
- Texto do PDF: manter como texto ou converter em curvas
- Valor da taxa da plataforma do editor (hoje R$ 5, demonstrativo)
- Tamanho máximo de arquivo (hoje 25 MB, em `src/config/loja.js`)
- Domínio próprio (ex.: maniaadesivos.com.br)

## Editor "Crie sua arte" (0.7.0, validado localmente)

- [x] Fases 1 a 7 de `docs/EDITOR.md` (interface estilo Corel, objetos, texto, corte e vetores, imagens, pré-impressão, mockups)
- [x] Tela no painel para tamanhos, materiais e tamanho personalizado
- [x] Exportar só com login; cliente recebe prévia com marca-d'água
- [ ] Itens ainda não feitos em `docs/EDITOR.md` (seção 5): cor especial de corte no PDF, marcas de corte, CMYK, conta-gotas/borracha, modelos cadastrados no painel, IA (opcional)
- [ ] Proteção da exportação no servidor (hoje a regra roda no navegador)
- [ ] Testar o editor com a equipe e o cliente antes de publicar
- [ ] Modelo de preço da arte (material + serviço) e se o site exibe valores
