# Arquitetura

Site estático (Vite + HTML/CSS/JavaScript, sem framework), publicado no GitHub Pages.
Banco de dados: Supabase. No desenvolvimento roda **local** (Docker); o site publicado ainda usa o catálogo local, sem banco.

## Pastas

| Caminho | Responsabilidade |
|---|---|
| `index.html` | Loja: estrutura da página e conteúdo fixo (SEO: textos, endereço, dados estruturados). |
| `entrar/`, `conta/`, `admin/`, `criar-arte/`, `privacidade/` | Demais páginas (login e cadastro, Minha conta, painel da equipe, editor, termos). Cada uma tem o script em `src/paginas/`. |
| `src/main.js` | Ponto de entrada: fontes, ícones, carrega o catálogo e liga os componentes. |
| `src/config/loja.js` | Dados da empresa (WhatsApp, endereço, links) e limites (arquivo de arte). |
| `src/dados/catalogo.js` | Catálogo local: **fonte única** dos produtos. Gera o `supabase/seed.sql` e serve de reserva sem banco. |
| `src/servicos/` | Regras e acesso a dados, sem DOM: `supabase` (cliente), `catalogo`, `pedidos` (pedido, orçamento, envio de arquivo), `precos`, `carrinho`, `whatsapp`, `arquivos`, `autenticacao` (login, cadastro, senha), `conta` (perfil, pedidos, endereços, favoritos), `artes` (artes salvas), `admin` (painel da equipe), `demo` (modo demonstração), `validacao` (CPF, telefone, e-mail, senha, caminho de volta). |
| `src/paginas/` | Script de cada página além da loja: `entrar`, `conta`, `admin`, `criar-arte`, `texto`. |
| `src/editor/` | Editor "Crie sua arte": um módulo por ferramenta ou painel (lista em `docs/EDITOR.md`). Núcleo em `tela.js` (Fabric.js); regras puras e testadas em `contorno-corte.js`, `conferencia.js` e `imagem.js`. |
| `src/componentes/` | Interface: um arquivo por parte da tela (vitrine, destaques, seções, cada janela), `icones.js`, `formulario.js` (campos, máscaras e erros dos formulários de conta) e `janela-termos.js` (termos em janela, lidos da página `privacidade/`). |
| `src/utils/` | Funções genéricas: formatação, escape de HTML, caminhos de `public/`, mensagens de erro. |
| `src/estilos/` | CSS. `tokens.css` concentra cores, fontes e medidas; `base.css` tem botões, campos e estados; os demais são por área. |
| `src/icones/sprite.svg` | Ícones (Lucide e Simple Icons), inseridos uma vez no `<body>` e usados com `<use href="#i-nome">`. |
| `public/fontes/editor/` | Fontes TTF do editor (entram no PDF), com as licenças ao lado. |
| `public/img/` | Imagens: `marca/` (logo recortada, ícones, imagem de compartilhamento), `produtos/`, `trabalhos/` (ilustrativas). |
| `supabase/` | Configuração local (`config.jsonc`), migrações SQL, `seed.sql` (gerado), `templates/` (e-mails em português) e `functions/` (Edge Functions `login-cpf`, `login-equipe` e `equipe-acesso`). |
| `scripts/gerar-seed.js` | Gera o `seed.sql` a partir do catálogo local. |
| `testes/` | Testes das regras com `node:test`. |

## Banco (Supabase)

- **Tabelas:** `categorias`, `produtos`, `produto_opcoes`, `servicos`, `portfolio`, `destaques` (leitura pública dos ativos) e `pedidos`, `pedido_itens`, `orcamentos` (sem acesso direto do público).
- **Escrita só por funções:** `criar_pedido` e `criar_orcamento` (SECURITY DEFINER) validam os dados e **recalculam o preço no banco**; o valor enviado pelo navegador é ignorado. Erros de validação têm mensagens próprias; os demais viram texto genérico no site (`utils/erros.js`).
- **Arquivos:** bucket privado `artes` (25 MB; PDF, SVG, PNG, JPG, WEBP). O público só pode **enviar** para `entrada/<uuid>/<nome>`; não pode listar nem baixar.
- **Contas:** Supabase Auth (e-mail e senha com confirmação por e-mail; Google quando configurado). A tabela `perfis` (nome, CPF, WhatsApp, papel) é criada por trigger no cadastro. O cliente não muda papel, e-mail nem CPF já definido (trigger `proteger_perfil`).
- **Dados do cliente:** `enderecos`, `favoritos` e `artes`, cada um só visível e editável pelo dono (RLS). Pedidos e orçamentos ganham `cliente_id` automaticamente quando há login, e o cliente lê só os seus.
- **Login por CPF:** Edge Function `login-cpf` acha o e-mail pelo CPF e entra com a senha. Erro sempre genérico ("CPF ou senha incorretos") e bloqueio de 15 min após 5 erros (`tentativas_login_cpf`, sem acesso público).
- **Taxa da arte:** a tabela `opcoes_arte` define a taxa de cada opção (R$ 5 para "Criei no editor do site", demonstrativo). `criar_pedido` soma a taxa por item.
- **Portas locais:** 5532x (API 55321, banco 55322, Studio 55323, e-mails de teste no Mailpit 55324), para não colidir com outros projetos na máquina.
- **Equipe:** papéis `admin`, `atendimento` e `producao` (em `perfis`, definidos pelo SQL/Studio) veem todos os pedidos, orçamentos e perfis (`eh_equipe()`) e mudam status só pela função `alterar_status`, que valida os valores.
- **Funcionários e encaminhamento:** `funcionarios` (fichas públicas; `perfil_id` liga a ficha à conta e não é exposto ao público) e `areas` (serviços da gráfica com responsável). Triggers põem o responsável em orçamentos novos (pelo nome do serviço) e pedidos novos (pela categoria do produto). `encaminhar` (qualquer pessoa da equipe) passa um item adiante; `definir_responsavel_area` só o admin (`eh_admin()`). `meu_funcionario()` diz a ficha de quem está logado. Fonte das fichas e áreas: `src/dados/equipe.js` (vai para o seed).
- **Depoimentos:** `enviar_depoimento` (público) grava como `pendente`, com validação e limite de 300 pendentes; o público só lê os `aprovado`; `moderar_depoimento` só o admin. Foto opcional no bucket privado `depoimentos` (3 MB, JPG/PNG/WEBP, `entrada/<uuid>/foto.jpg`): o público só vê fotos de depoimentos aprovados (link temporário), a equipe vê todas.
- **Configurações:** tabela `configuracoes` (leitura pública), alterada só por `definir_configuracao` (admin; só chaves existentes, mesmo tipo de valor). Hoje: `pedir_avaliacao_google`. No navegador: `servicos/configuracoes.js`.
- **Confirmação do cadastro:** o e-mail traz um código de 6 dígitos (`{{ .Token }}`); a tela "Confirme seu e-mail" (`paginas/entrar.js`) confere com `verifyOtp`. Regras em `servicos/verificacao.js` (30 s entre reenvios, 5 tentativas por código, guardado na aba); o banco também segura (`auth.email.max_frequency` e `rate_limit.token_verifications`).
- **Acesso da equipe:** só o administrador, pela Edge Function `equipe-acesso` (confere `eh_admin()` com o login de quem chama; usa a chave de serviço): convidar (e-mail sem conta recebe o convite; conta existente só é ligada), reenviar, senha do administrador e remover. Não mexe em conta de outro administrador. Liga `funcionarios.perfil_id` e o papel; registra em `registro_acessos_equipe` (só o admin lê). Situação via função `acessos_equipe()`. No site: `servicos/acesso-equipe.js` + `paginas/admin-acessos.js`; o convite volta para `/entrar/?convite=1` (tela "Crie sua senha" → painel; `usarSessaoDoConvite` monta a sessão a partir do link, porque o site usa PKCE). Conta da equipe não precisa de CPF e WhatsApp (`cadastroCompleto`).
- **Senha do administrador:** segunda senha das contas de atendimento e produção, só do admin (a do funcionário não muda). Gravada por `equipe-acesso` (ação `senha_admin`) como hash bcrypt em `senhas_admin_equipe` (sem RLS aberta; funções `definir_senha_admin` e `conferir_senha_admin` só para a chave de serviço). No login por e-mail, se a senha normal falhar, `entrarComEmail` chama a Edge Function `login-equipe`: confere o hash, abre a sessão do funcionário com um link de acesso gerado e usado no servidor (nenhum e-mail sai) e devolve os tokens. Limite de 5 erros / 15 min por e-mail (`tentativas_login_equipe`); cada entrada registra `entrada_admin` e avisa o funcionário. No modo demonstração: `perfil.senhaAdmin`.
- **Ambientes do banco:** `npm run dev` usa o Supabase local (`.env.local`); `npm run dev:nuvem` usa o da nuvem (`.env.nuvem.local`, modo `nuvem` do Vite). `supabase/config.jsonc` → `remotes.producao` troca site_url e URLs de retorno no `config push`. Na nuvem: `db push --remote`, `functions deploy --use-api`, `config push`; nunca rodar `contas-teste.sql` lá.
- **Chat do pedido:** tabela `mensagens` (pedido ou orçamento, texto até 1000). Lê e escreve só o dono do pedido (`dono_da_conversa`) e a equipe; autor, "é da equipe" e horário vêm do trigger `preparar_mensagem` (o navegador não decide). `marcar_mensagens_lidas` marca as do outro lado. No site: `servicos/mensagens.js` + `componentes/chat.js`.
- **Notificações:** tabela `notificacoes` criada só por triggers (status do pedido/orçamento mudou, equipe respondeu no chat; mensagens da mesma conversa se agrupam até serem lidas). O cliente só lê, marca como lida e apaga as próprias. No site: `servicos/notificacoes.js` + `componentes/sininho.js`.
- **Preferências e foto:** `perfis.email_pedidos`, `perfis.email_mensagens` e `aceita_novidades` (promoções); `perfis.foto` aponta para o bucket público `avatares` (1 MB, `<id da conta>/arquivo`, cada um só grava na própria pasta).
- **Realtime:** mensagens e notificações chegam na hora pelo Realtime do Supabase. Sem ele (no banco local está desligado em `config.jsonc`), o site consulta a cada 8 s (chat aberto) ou 30 s (sininho).
- **E-mails:** `npm run emails` gera os modelos de `supabase/templates/` a partir de um layout só (`scripts/gerar-emails.js`): os da conta ficam ligados em `config.jsonc` (confirmar cadastro, nova senha, trocar e-mail, link de acesso, convite, código e avisos de senha/e-mail trocados); os de pedido (`templates/pedidos/`) estão prontos para quando existir envio automático. Logo em `public/img/email/logo.png` (endereço absoluto do site publicado). Os de pedido têm prévia com foto (`{{ foto }}`), vitrine com os primeiros produtos do catálogo (fotos JPG em `public/img/email/produtos/`, porque o Outlook não abre WebP) e, no "pronto", o mapa `public/img/email/mapa-loja.jpg`, gerado por `node scripts/gerar-mapa-email.js` a partir de `loja.coordenadas` (OpenStreetMap + Edge/Chrome sem janela + ffmpeg; rodar só se a loja mudar).
- **Contas de teste locais:** `supabase/contas-teste.sql` (rodado pelo `db:seed`) cria cliente, admin, Neia (atendimento) e Guilherme (produção), fictícios, e liga as fichas. Nunca aplicar na nuvem.
- **Sem variáveis de ambiente** (`VITE_SUPABASE_*`), o site usa o catálogo local e liga o **modo demonstração** (`loja.modoDemonstracao`): contas de teste, pedidos, orçamentos, endereços, favoritos e artes ficam no `localStorage` (`servicos/demo.js`), com as mesmas funções dos serviços reais. Serve só para apresentar o site; não é seguro nem compartilhado. Desligando a opção, o login some e o pedido segue só pelo WhatsApp.

## Fluxos

- **Site ou WhatsApp:** antes do checkout e do orçamento (depois do aviso de fora do horário) a janela `componentes/canal-dialogo.js` pergunta por onde seguir. WhatsApp abre a conversa com a loja já com o carrinho ou o serviço na mensagem; site abre o formulário.
- **Compra:** produto → personalização → carrinho (`localStorage`) → checkout → envio dos arquivos e registro do pedido (com banco) → tela de sucesso com o número, o botão do WhatsApp e (se ligado no painel) o convite para avaliar no Google. Não há pagamento on-line.
- **Orçamento:** tipo de serviço → categorias, partes com tamanhos prontos e quantidade conforme o serviço (`areas.orcamento` no banco, editável no painel em `paginas/admin-orcamento.js` pela função `salvar_servico_orcamento`; padrão em `dados/orcamento.js`; ícones desenhados em `config/icones-orcamento.js`, viram `#i-o-<nome>`; o texto sai de `servicos/orcamento.js`) → referência PNG/JPG/PDF com prévia → envio e registro (com banco) → prévia da mensagem → WhatsApp.
- **Sessão:** "Manter conectado" guarda a sessão no `localStorage`; desmarcado, no `sessionStorage` (só a aba). O código do PKCE fica sempre no `localStorage`, porque os links de e-mail abrem em outra aba (`servicos/supabase.js`).
- **Celular:** categorias e serviços da loja deslizam para o lado; janelas sobem da parte de baixo, com o total e o botão de adicionar sempre visíveis; no editor a arte fica presa no topo e as ferramentas rolam por baixo.
- **Encaminhamento:** pedido ou orçamento chega → já vai para quem cuida do serviço → aparece na **Minha fila** dessa pessoa (funil por status) → ela pode passar para um colega no próprio cartão. O admin vê o **funil por responsável** e muda quem cuida de cada serviço em **Encaminhamento**; itens sem responsável aparecem em destaque.
- **Depoimentos:** botão na página inicial → janela (nota, nome, texto e foto opcional) → fica "em análise" → admin aprova em **Depoimentos** → aparece na seção da página inicial.
- **Fora do horário:** `loja.horarioAtendimento` (fuso de Brasília, `servicos/horario.js`). O topo mostra "Aberto agora" ou "Fechado · voltamos …"; com a loja fechada, antes do checkout ou do orçamento aparece uma janela (uma vez por visita) dizendo quando a equipe volta, e a compra segue normal. No painel, itens que chegaram fora do horário têm o selo "Fora do horário". Clicar no horário (topo, contato, rodapé) abre a semana com o dia de hoje e `loja.notaHorario`. Feriados ainda não contam.
- **Carregamento:** tela preta com a logo (`#splash`, estilo e script no `<head>` do `index.html`, para valer antes do CSS do site) até as fontes e a foto do banner carregarem (máx. 2,5 s); sai em `componentes/splash.js`. Sem JavaScript ela nem aparece.
- **Animações da home** (biblioteca Motion): `componentes/animacoes.js` + `estilos/animacoes.css`. Na primeira visita ou ao recarregar (F5/Ctrl+Shift+R; o navegador não diferencia os dois), a tela preta sobe como cortina e cada parte do topo entra como um slide, em sequência (~1,4 s). Se o navegador reabrir a página já rolada, não monta (só o que está à vista anima). Sempre: seções e cartões deslizam ao entrar 15% na tela e animam até o fim; no fim da página o que faltar aparece; barra de progresso da rolagem e paralaxe na foto do "Sobre". Banners (`componentes/destaques.js`) trocam a cada `loja.intervaloDestaquesMs`, como slide, com pausa por mouse/foco e deslizar no celular.
- **Tema claro/escuro/automático:** `componentes/tema.js` liga os botões `[data-alternar-tema]` e guarda a escolha (`mania-tema`: `claro`, `escuro` ou `sistema`, que segue o aparelho; escolha completa em Minha conta → Configurações). O script do `<head>` de cada página põe `data-tema="escuro"` no `<html>` antes da primeira pintura; as cores do escuro ficam em `estilos/tokens.css` (e as fixas do painel no fim de `admin.css`). Cor nova: sempre por variável, para funcionar nos dois temas. Claro é o padrão.
- **Páginas internas:** o `<head>` esconde a página até o CSS chegar; `componentes/pagina-pronta.js` (importado logo após os estilos) mostra.
- **Favorito sem login:** o produto fica em `sessionStorage` (`favoritoPendente`) e é salvo quando a pessoa volta logada.
- **Reduzir movimento:** com a opção ligada no sistema (no Windows, "Efeitos de animação" desligado faz o Chrome pedir isso), nada desliza: as mesmas animações viram só transparência e os banners continuam trocando.
- **Chat do pedido:** cliente abre "Mensagens" no pedido ou orçamento; a equipe conversa na janela de detalhes do painel. Pedidos com mensagem nova ou observação do cliente ganham selo na lista e no funil. Pedido feito sem conta não tem chat (só WhatsApp).
- **Entrega:** `loja.entregaDisponivel` (hoje `false`): a opção "Entrega" do checkout aparece desativada com "em breve" e Endereços mostra o aviso de retirada na loja.
- **Painel da equipe:** `admin/`, com visual de sistema próprio (`estilos/admin.css`: menu lateral escuro, busca, indicadores, fluxo de produção, tabelas que viram cartões no celular e janela de detalhes). Seções: visão geral, Minha fila (quem tem ficha), pedidos e orçamentos (com responsável), encaminhamento, equipe (perfis com números), depoimentos (só admin) e clientes. Abre só para a equipe; quem é cliente vê "Acesso restrito". Minha conta mostra o link "Painel da equipe" para esses papéis.
- **Conta:** `entrar/` (e-mail ou CPF, Google, cadastro, esqueci a senha, completar cadastro) → volta para a página de origem (`?voltar=`, só caminhos do próprio site). `conta/` tem faixa de perfil (com foto), sininho de notificações e abas (início com atalhos e acompanhamento do pedido, pedidos com linha do tempo, quem cuida, itens com foto e chat, orçamentos, minhas artes, favoritos, endereços com o aviso de retirada na loja, meus dados e configurações: foto, tema, e-mails e senha). Pedido com novidade (mensagem da equipe ou pronto) aparece aberto e destacado. Cada pessoa vê só os próprios pedidos, mesmo sendo da equipe. No checkout, nome, WhatsApp e endereço principal vêm preenchidos.
- **Crie sua arte:** produto, material e tamanho (prontos com medida, personalizado ou "Outro") → área com sangria de 2 mm e margem de segurança → edição (ferramentas, painéis, modelos) → conferência para impressão → salvar na conta (ou rascunho no navegador) → PDF vetorial no tamanho final + sangria, com as fontes embutidas → carrinho (ou orçamento, no "Outro") com o arquivo enviado. Exportar: cliente só prévia com marca-d'água; equipe, arquivos limpos.
- **Arquivos de arte:** validados no navegador (tipo e tamanho). Ficam em memória até o checkout; se a página for recarregada, só o nome continua no carrinho e o cliente anexa o arquivo no WhatsApp.

## Regras importantes

- O preço é sempre recalculado: no navegador (`servicos/carrinho.js`) e de novo no banco.
- Todo texto vindo de dados passa por `escaparHtml` antes de ir para o HTML.
- Os componentes recebem os dados de `carregarCatalogo()`; não leem `dados/catalogo.js` direto (exceto opções e orientações de arte, que são fixas).
- Imagens e arquivos de `public/` são referenciados por `urlPublica()`, que respeita o caminho do GitHub Pages (`BASE_PATH`).

## Limitações conhecidas

- O link de impressão 3D (Quartzo Studio) fica em `loja.impressao3d` (`src/config/loja.js`).
- Telefone, endereço e horário aparecem no `index.html` (para SEO) **e** em `src/config/loja.js` (para o WhatsApp). Ao mudar, alterar os dois.
- A URL do site está escrita em `index.html`, `public/robots.txt` e `public/sitemap.xml`. Mudar se o endereço mudar (ex.: domínio próprio).
- O banco local só existe neste PC (Studio em http://127.0.0.1:55323).
- Fichas da equipe (nome, cargo, foto, apresentação) só mudam pelo `src/dados/equipe.js` + seed, ou pelo Studio. Não há tela para cadastrar funcionário.
- O crédito do rodapé aponta para `loja.credito.url` (hoje o perfil do GitHub); trocar pela página própria quando existir.
- O `supabase-js` deixa o JavaScript do site com ~70 KB (gzip). Pode ser carregado sob demanda depois, se necessário.
- O editor pesa ~290 KB (gzip) e só carrega na página `criar-arte/`; pdf.js, ag-psd, paper.js, opentype.js e imagetracerjs carregam só quando usados. O aviso de "chunk" grande no build vem daí.
- `npm audit` aponta 3 alertas altos em `jsdom`/`parse5`, dependências do Fabric.js usadas só no Node. Não vão para o navegador.
- `npm run db:seed` recria o banco **inclusive as contas** de teste.
- Os e-mails de `supabase/templates/` valem só no local; na nuvem, copiar no painel do Supabase.
