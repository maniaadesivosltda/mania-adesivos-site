# Histórico de alterações

## 0.8.3 — 23/12/2026 (publicado; site ligado ao banco oficial)

- Senha do administrador nas contas da equipe: além da própria senha (que só o funcionário sabe e não muda), cada conta de atendimento ou produção pode ter uma segunda senha definida no painel (Equipe → "Senha do administrador"). O admin entra com o e-mail do funcionário e essa senha, pela tela de login de sempre. Guardada só como hash; 5 erros bloqueiam por 15 min; cada entrada vai para o histórico da ficha e para o sininho do funcionário. Substitui o "Definir senha", que trocava a senha da pessoa. Edge Function nova `login-equipe`.
- "Trocar e-mail" na ficha da equipe: a mesma conta passa a usar o e-mail novo (pedidos, histórico e senha do administrador continuam); quem ainda não criou a senha recebe o link no e-mail novo.
- Correção: ao trocar o e-mail da conta, o perfil ficava com o antigo e os logins por CPF e com a senha do administrador procuravam o e-mail errado. Agora o perfil acompanha a conta.
- Supabase na nuvem criado (projeto `mania-adesivos`, São Paulo): migrações, catálogo e fichas da equipe, funções, e-mails da Mania pelo Gmail da loja (SMTP), endereço do site publicado nas URLs de retorno. Conta de administrador e contas da Neia e do Guilherme criadas. O site publicado passou a usar esse banco (sai do modo demonstração).
- `npm run dev:nuvem` (porta 5175): site local ligado ao banco da nuvem (`.env.nuvem.local`, fora do git).
- Convite da equipe personalizado: foto, nome e função da ficha, serviços que a pessoa cuida e um recado do administrador (já vem escrito no painel e pode ser mudado). Fotos em JPG em `public/img/email/equipe/`.

## 0.8.2 — 23/12/2026 (publicado junto com a 0.8.3)

- Cadastro confirmado por código de 6 dígitos (o e-mail mostra o código e um botão de reserva): reenvio só a cada 30 s (no site e no banco, `max_frequency`), 5 tentativas por código e depois só com código novo; login com e-mail sem confirmar abre a tela do código.
- Acesso da equipe no painel (Equipe, só administrador): convidar por e-mail ("Você entrou para a equipe da Mania", a pessoa cria a senha e cai no painel), reenviar convite, definir senha para entrar na conta do funcionário (ele recebe aviso no sininho) e remover acesso. Tudo registrado e visível na ficha. Edge Function `equipe-acesso`; contas de administrador não são mexidas por outro administrador. Conta da equipe não precisa de CPF e WhatsApp.
- E-mails de pedido como nos marketplaces: situação, foto grande do item, resumo e "Confira mais produtos" (4 produtos do catálogo). "Pedido pronto" com mapa real da loja (OpenStreetMap), endereço e horário.
- Painel: aviso amarelo nas janelas de acesso.

## 0.8.1 — 23/12/2026 (publicado junto com a 0.8.3)

- Aviso de fora do horário conforme o momento: lua só à noite; antes de abrir ("Ainda não começamos o atendimento de hoje") e em dia sem atendimento, relógio com fundo de manhã. O selo "Fechado agora" segue a mesma regra.

## 0.8.0 — 23/12/2026 (publicado)

- Chat do pedido: cliente e equipe conversam em cada pedido e orçamento (Minha conta → "Mensagens"; painel → detalhes). Enter envia, mostra quem escreveu e "lida". Só o dono e a equipe veem; autor definido pelo banco.
- Cartão do pedido refeito: aberto e destacado quando pede atenção (mensagem nova da equipe, pronto para retirar), quem cuida do pedido (foto, nome, cargo e serviço), itens com foto do produto, tamanho, material, quantidade, arte e preços, observação, total, endereço da loja com mapa.
- Painel: selos "mensagem nova" e "tem observação" na lista e no funil; observação do cliente em destaque.
- Sininho de notificações em Minha conta (pedido mudou de etapa, equipe respondeu), com contador.
- Nova aba Configurações: foto de perfil, tema claro/escuro/automático, e-mails que quer receber (andamento, mensagens, promoções) e trocar senha. Promoções e senha saíram de "Meus dados".
- Endereços: aviso de que os pedidos são retirados na loja (endereço, horário, como chegar, combinar retirada). No checkout, "Entrega" aparece como "em breve".
- Listas suspensas, caixas de marcar, botões de opção, seletor de arquivo, cor e faixa com o visual do site (sem a cara de formulário padrão do navegador).
- E-mails com logo, cores e layout da Mania: confirmar cadastro, nova senha, trocar e-mail, link de acesso, convite, código de confirmação e avisos de senha e e-mail trocados; modelos de pedido prontos para o envio futuro.
- Correção: em Minha conta, quem é da equipe via os pedidos de todos os clientes; agora cada um vê só os seus.

## 0.7.0 — 23/12/2026

- Editor "Crie sua arte" refeito no estilo Corel/Photoshop (detalhes em `docs/EDITOR.md`): topo com zoom, tela cheia e modo Simples/Avançado; barra de propriedades conforme a seleção; caixa de ferramentas; painéis recolhíveis; réguas em cm; barra de status.
- Camadas (ocultar, bloquear, renomear, arrastar), multi-seleção, alinhar, distribuir, agrupar, espelhar, medidas em cm, grade e encaixe, 11 formas, degradê, contorno tracejado, transparência e sombra.
- Texto: 23 fontes por categoria (carregadas sob demanda e embutidas no PDF), espaçamento, entrelinha, texto em curva e converter em curvas.
- Contorno de corte automático (adesivo recortado), caneta Bézier, edição de nós e operações entre formas (unir, interseção, subtrair, excluir).
- Imagens: brilho, contraste, saturação, nitidez, desfoque, P&B, sépia, inverter, recorte, remover fundo liso, vetorizar e colocar imagem dentro de forma.
- Importa PDF/AI (como imagem) e PSD (camadas); arrastar imagem de outra aba do navegador e colar com Ctrl+V.
- Conferência para impressão (resolução, margem, texto pequeno, contorno fino), com pergunta antes de pedir.
- Modelos prontos, 40 ícones vetoriais e simulação da arte na foto do produto.
- Exportar só com login: o cliente recebe prévia com marca-d'água; a equipe exporta PDF, SVG, PNG e o SVG do corte limpos.
- Tamanho personalizado e produto "Outro" (vira orçamento); aviso para usar em tela cheia; logo da Mania como marca-d'água no fundo cinza.
- Painel (admin) → "Produtos do editor": tamanhos, materiais e tamanho personalizado de cada produto.
- Login sem o quadro "Site em demonstração" (atalhos e senhas) e painel sem o selo "Demonstração": as contas de teste continuam valendo digitadas (`docs/CONTAS-TESTE.md`).
- Página do editor não trava se o banco não responder (usa o catálogo local depois de 8 s).

## 0.6.1 — 23/12/2026

- "Conheça a gráfica" virou "Faça seu orçamento aqui" (abre a escolha site ou WhatsApp).
- Orçamento com ícones próprios: serviços em cartões, tipo de veículo (hatch, sedã, SUV, picape, van, caminhão, moto), partes (veículo inteiro, portas, lateral, capô, frente, traseira, vidro perfurado, teto) e superfícies.
- Cada parte tem tamanhos prontos (medidas comuns do mercado), "Outra medida" ou "A medir"; quantidade com opções prontas ou outra, entre o mínimo e o máximo do serviço.
- Painel (admin) → "Formulário de orçamento": editar nome, ícone, se aparece, categorias, partes, tamanhos, quantidade (prontas, mínima e máxima) e campo extra; criar serviços novos. Validação também no banco.
- Mensagem do WhatsApp e detalhe do orçamento no painel com uma medida por linha.
- Faixa de benefícios clicável: catálogo, "Crie sua arte", endereço da gráfica e WhatsApp da loja.
- WhatsApp do Guilherme (31) 8927-1075 no contato e no rodapé, ao lado do da Neia.
- "Crie sua arte" na página inicial: "Pague mais barato." Orçamento com "Já tenho a arte pronta", que torna o envio do arquivo obrigatório.
- Carrinho: o "–" com uma unidade fica vermelho e pergunta antes de remover (o "Remover" também); miniatura da arte do editor no lugar da foto do produto; "Retirada na loja" (sem "grátis") com botão do Google Maps.
- Painel (admin) → Pedidos: "Exibir preços no site". Desligado, loja, carrinho, checkout e mensagens mostram "A combinar".
- Banco: tamanho personalizado ("Personalizado: 25 × 40 cm") aceito nos produtos com limites (preço a combinar); base para o editor e para editar tamanhos e materiais no painel (`salvar_produto_editor`).

## 0.6.0 — 23/12/2026

- WhatsApp da loja: (31) 97314-3425 (pedidos, orçamentos e botões). O (31) 98905-4856 aparece como da Neia. Os números abrem o WhatsApp, não a ligação.
- Contato separado em "Visite a gráfica", "Acompanhe nossos trabalhos" (Instagram) e "Atendimento no WhatsApp". A nota do Google saiu da página.
- Convite "Gostou do atendimento? Deixe seu feedback no Google" só na tela de pedido concluído, ligado e desligado pelo admin em Depoimentos.
- Antes de finalizar o pedido ou pedir orçamento, a pessoa escolhe entre seguir pelo site ou pelo WhatsApp da loja.
- Orçamento: tipo de serviço em botões (com "Outro"), medidas conforme o serviço (frente, traseira, laterais… com largura × altura, ou "a equipe mede"), quantidade nos impressos e referência PNG, JPG ou PDF com prévia.
- Depoimento: sem "quem te atendeu"; foto opcional do trabalho (reduzida no navegador), visível no site só depois de aprovada.
- Janela de horários ao clicar no horário (topo, contato e rodapé), com o dia de hoje em destaque e a nota de que às vezes a loja fica até mais tarde.
- Faixa de Impressão 3D no estilo da Quartzo Studio (logo, foto e cores), com links para o Mercado Livre e a Shopee dela.

## 0.5.2 — 23/12/2026

- Tema claro (padrão) ou escuro em todas as páginas, com botão "Tema escuro / Tema claro" no topo; a escolha fica no navegador.
- Nenhuma página aparece mais "crua" enquanto carrega (entrar, conta, painel, editor e privacidade).
- Favoritar sem estar logado: depois de entrar, o produto já volta favoritado.

## 0.5.1 — 23/12/2026

- Tela preta de carregamento: a página não aparece mais "crua" ao recarregar.
- Montagem refeita com a biblioteca Motion: cada parte do topo entra como um slide; ao recarregar com a página rolada, não monta (o topo bugava).
- Seções animam ao entrar na tela e terminam a animação mesmo se a rolagem parar; barra de progresso da rolagem.
- Banner: o risco vermelho não atravessa mais o título, pontos numa pílula escura (visíveis em qualquer foto), botão do cartão vermelho não vaza, troca como slide e continua trocando com "reduzir movimento".
- Benefícios em 2 colunas entre 800 e 1100 px.
- Crédito do rodapé aponta para https://srtob.github.io/.

## 0.5.0 — 23/12/2026

- Equipe: fichas da Neia e do Guilherme com foto, na página inicial ("Nossa equipe") e no painel (perfil com números e serviços).
- Encaminhamento: cada serviço tem um responsável; pedidos e orçamentos já chegam para a pessoa certa. Painel com Minha fila, funil por responsável, repasse entre colegas e filtro por pessoa.
- Depoimentos: envio pela página inicial, análise e aprovação pelo administrador.
- Aviso de fora do horário: selo no topo e janela antes de comprar ou pedir orçamento, dizendo quando a equipe volta.
- Animações: abertura rápida na primeira visita (e ao recarregar), seções que aparecem ao rolar, banners com transição e efeito nos botões.
- Rodapé com o crédito de quem fez o site.
- Contas de teste da demonstração para a Neia e o Guilherme.

## 0.4.1 — 23/12/2026

- Painel da equipe redesenhado: menu lateral escuro, busca, indicadores, fluxo de produção, tabelas com troca de status e janela de detalhes do pedido e do orçamento.
- Minha conta redesenhada: faixa de perfil, abas, atalhos (pedido, orçamento, WhatsApp, editor) e linha do tempo de cada pedido.
- Versão de celular revisada: categorias e serviços deslizam para o lado, janelas sobem de baixo com o total fixo, editor com a arte presa no topo.
- Imagens novas do cliente (produtos, portfólio, login, "Crie sua arte", compartilhamento, ícones e logo para fundo claro).
- Corrigido: o link "Painel da equipe" em Minha conta só aparecia depois de salvar os dados.

## 0.4.0 — 23/12/2026

- Painel da equipe (`/admin/`): visão geral, pedidos com filtro e troca de status, orçamentos e clientes, com WhatsApp do cliente.
- Permissões da equipe no banco (`eh_equipe`, `alterar_status`) e contas de teste locais (cliente e admin).
- Modo demonstração no site publicado: contas de teste e dados guardados no navegador, com atalhos "Entrar como cliente" e "Entrar como equipe".

## 0.3.0 — 23/12/2026

- Conta do cliente: cadastro com confirmação por e-mail, login por e-mail ou CPF, esqueci a senha e botão do Google (aguardando configuração).
- Minha conta: pedidos, orçamentos, minhas artes, favoritos, endereços e meus dados (troca de senha inclusa).
- Editor "Crie sua arte": monta a arte no tamanho do produto e gera PDF vetorial; quem cria no editor paga só material e taxa da plataforma.
- Loja: link da conta no cabeçalho, favoritos nos produtos, chamada do editor e checkout preenchido para quem está logado.
- Banco: perfis, endereços, favoritos, artes, opções de arte com taxa e vínculo de pedidos ao cliente, tudo com RLS.
- Página de termos e privacidade (texto base, a revisar), que também abre numa janela durante o cadastro.
- Login com "Manter conectado" (desmarcado, a sessão vale só na aba) e "Continuar como visitante".
- Botão do Google com o "G" colorido oficial; logo com fundo transparente nas páginas.
- Impressão 3D: link no menu e faixa em Serviços levando ao catálogo da Quartzo Studio.

## 0.2.0 — 23/12/2026

- Novo visual: cabeçalho grafite da cor do fundo da logo, logo recortada sem distorção, fontes Saira e Inter, ícones Lucide e logos do WhatsApp, Instagram e Google.
- Banco de dados Supabase local: catálogo, pedidos, orçamentos e envio de arquivos de arte, com preço recalculado e validações no banco.
- Pedido e orçamento recebem número, que vai na mensagem do WhatsApp.
- Textos dos produtos reescritos, com lista de detalhes e orientações para preparar o arquivo.
- Favicon e imagem de compartilhamento próprios.
- Créditos e licenças de fontes e ícones em `docs/CREDITOS.md`.

## 0.1.0 — 22/12/2026

- Primeira versão do site, baseada no mock aprovado: cabeçalho com busca e categorias, banners rotativos, catálogo com filtros e ordenação, serviços, portfólio (imagens ilustrativas), sobre, contato e avaliações do Google.
- Personalização de produto (tamanho, acabamento, quantidade, arte) e carrinho salvo no navegador.
- Checkout e orçamento enviados pelo WhatsApp.
- SEO: título, descrição, Open Graph, dados estruturados (LocalBusiness), `robots.txt` e `sitemap.xml`.
- Publicação automática no GitHub Pages com testes antes do build (Node 24).
