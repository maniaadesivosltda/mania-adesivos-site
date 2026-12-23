# Decisões técnicas

Formato: data · decisão · motivo. Propostas ainda não aprovadas ficam em "Em aberto".

## Decididas

- **22/12/2026 · Conta do GitHub exclusiva da Mania Adesivos.**
  Não usar a conta pessoal `SrTob`. O projeto fica com o cliente, separado dos outros projetos.
- **22/12/2026 · Hospedagem no GitHub Pages.**
  Pedido do cliente. Gratuito, mas só serve arquivos estáticos: banco e lógica de servidor ficam num serviço externo.
- **22/12/2026 · Formato padrão das artes: PDF vetorial.**
  É o fluxo de trabalho da gráfica. A arte não pode virar imagem (bitmap): precisa continuar vetorial para impressão e recorte.
- **22/12/2026 · Arquivos fora do Supabase; no banco, só dados.**
  O plano gratuito do Supabase tem cerca de 1 GB de arquivos e 500 MB de banco (conferir na página oficial de preços). Os PDFs ficam em outro lugar e o Supabase guarda só o registro (pedido, cliente, link do arquivo).
  Destino dos arquivos: armazenamento local por enquanto, Google Drive da conta da Mania depois (ver "Em aberto").

- **22/12/2026 · Stack: Vite + HTML/CSS/JS sem framework.**
  Build simples para o GitHub Pages, com poucas dependências (Vite, supabase-js e fontes).
- **22/12/2026 · Repositório `maniaadesivosltda/mania-adesivos-site`.**
  Nome pedido pelo cliente. O site fica em `https://maniaadesivosltda.github.io/mania-adesivos-site/`.
- **22/12/2026 · Checkout e orçamento pelo WhatsApp, sem pagamento on-line.**
  Pagamento exige gateway, conta e servidor; até lá o pedido vai montado para o WhatsApp e a equipe confirma valores e pagamento. O mock simulava pagamento; não foi copiado para não parecer cobrança real.
- **23/12/2026 · Banco: Supabase, rodando local (Docker) por enquanto.**
  Escolha do cliente. Postgres com regras de acesso (RLS) e funções que validam e recalculam o preço no banco; serve também ao app futuro. Portas 5532x para não colidir com outros projetos. O site publicado continua sem banco até existir um projeto Supabase na nuvem.
- **23/12/2026 · `src/dados/catalogo.js` é a fonte única do catálogo.**
  Gera o `seed.sql` do banco e serve de reserva quando o site roda sem banco (GitHub Pages).
- **23/12/2026 · Arquivos de arte no bucket local do Supabase (só no desenvolvimento).**
  Bucket privado, o público só envia. Substitui a ideia da pasta local. Em produção segue o plano do Google Drive (ver "Em aberto").
- **23/12/2026 · Identidade visual: fontes Saira (títulos) e Inter (texto), ícones Lucide e Simple Icons.**
  Saira itálica em caixa alta lembra as letras inclinadas da logo. Fontes e ícones ficam no projeto (sem CDN). Licenças em `docs/CREDITOS.md`.
- **23/12/2026 · Textos de produto próprios.**
  Textos de concorrentes servem só de referência; os do site são reescritos.

- **23/12/2026 · Login por e-mail, CPF e Google; área do cliente completa.**
  Escolha do cliente, no modelo do projeto Quartzo. Supabase Auth com confirmação por e-mail; CPF via Edge Function (o e-mail nunca é revelado). Cupons e carteira do Quartzo ficaram de fora (ver ROADMAP).
- **23/12/2026 · Editor "Crie sua arte": Fabric.js + jsPDF + svg2pdf.js (MIT).**
  O cliente monta a arte e paga só material + taxa da plataforma (R$ 5, demonstrativo). O PDF sai vetorial com as fontes **embutidas** (texto continua texto). Só fontes livres (OFL/Apache) que podem ir dentro do PDF.
- **23/12/2026 · Google só depois do cliente OAuth da conta Google da Mania.**
  O botão já existe; enquanto o provedor estiver desligado, avisa "ainda não disponível". As chaves vão em `supabase/.env` (fora do git), nunca no código.

- **23/12/2026 · Impressão 3D encaminhada para a Quartzo Studio.**
  Pedido do cliente: a Mania não imprime em 3D. O menu e a seção Serviços abrem o catálogo da Quartzo em outra aba; a URL fica em `loja.impressao3d`.
- **23/12/2026 · Logo transparente gerada a partir da original.**
  O fundo grafite da `logo.webp` aparecia como caixa sobre fotos. A `logo-transparente.webp` foi recortada por cor (serve só em fundo escuro). Versões finais em alta e para fundo claro: ver ROADMAP.

- **23/12/2026 · Modo demonstração no site publicado.**
  Pedido do cliente: mostrar login, Minha conta e o painel da equipe antes de existir o Supabase na nuvem. Sem banco, os dados ficam no navegador de quem testa, com contas fictícias de senha pública. Desliga sozinho quando o banco for configurado.
- **23/12/2026 · Painel da equipe em `/admin/`, com permissões no banco.**
  Leitura de tudo para os papéis da equipe e mudança de status por função que confere o papel. O papel só é dado pelo SQL/Studio, nunca pelo site.

- **23/12/2026 · Responsável por serviço, definido pelo administrador.**
  Cada serviço da gráfica tem uma pessoa (Neia: atendimento, criação e impressos; Guilherme: plotagem, fachadas, envelopamento, toldos e instalação). Divisão inicial sugerida, ajustável no painel. Pedido e orçamento novos já chegam para essa pessoa; qualquer um da equipe pode repassar.
- **23/12/2026 · Depoimentos só com aprovação.**
  Para não publicar spam nem texto ofensivo. O público envia; só o administrador aprova.
- **23/12/2026 · Fora do horário, a compra continua.**
  O cliente é avisado de quando a equipe volta, mas pode comprar e pedir orçamento a qualquer hora. Nada fica bloqueado.
- **23/12/2026 · Banco na nuvem: Supabase grátis em São Paulo, e-mails pelo Gmail da Mania.**
  O plano grátis só aceita e-mails personalizados com SMTP próprio; o Gmail da loja (senha de app) envia até 500 por dia, sem precisar de domínio. Arquivos grandes irão para um Google Drive dedicado (planejado).
- **23/12/2026 · Senha do administrador separada da senha do funcionário.**
  O admin entra na conta da Neia ou do Guilherme sem pedir a senha deles e sem trocá-la. É uma segunda senha só para contas de atendimento e produção, guardada como hash, com limite de tentativas, registro e aviso ao funcionário (transparência). Contas de cliente e de administrador não têm.

## Em aberto (aguardando aprovação)

- **Texto do PDF do editor: manter como texto ou converter em curvas.**
  Hoje vai como texto com a fonte embutida (menor e editável). Se a produção preferir curvas, dá para converter na exportação.
- **Valor da taxa da plataforma.** R$ 5 por item é demonstrativo; definir com a Mania (`opcoes_arte` no banco e `src/dados/catalogo.js`).

- **Supabase na nuvem para o site publicado.**
  Criar o projeto (plano gratuito), aplicar as migrações e configurar `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` como secrets do GitHub Actions. Exige conta e decisão do cliente.
- **Alternativas avaliadas para o editor** (decidido: Fabric.js, ver acima):
  - SVG-Edit (MIT): editor vetorial pronto, mas com interface antiga e difícil para cliente leigo.
  - Penpot (MPL-2.0): exige servidor próprio, incompatível com GitHub Pages.
  - Projetos "estilo Canva" de terceiros: alguns têm licenças com restrições (ex.: proibição de revenda); usar só como referência.
  O CorelDRAW não é código aberto; o equivalente livre é o Inkscape (desktop), que a equipe pode usar para abrir os SVG.
- **Armazenamento dos PDFs (local agora, Google Drive depois).**
  O envio passa por `enviarArquivo()` em `src/servicos/pedidos.js`. Hoje grava no bucket do Supabase local; depois, troca-se só essa função pela do Drive.
  Drive: uma função do Supabase (Edge Function) envia o arquivo para uma pasta do Drive **da conta Google da Mania**, autenticada por OAuth. O token de acesso fica guardado como secret no Supabase, nunca no site. O link do arquivo é salvo no banco.
  Conta de serviço do Google não serve: ela não tem espaço próprio no Drive.
  Limite: 15 GB gratuitos, divididos entre Drive, Gmail e Fotos. Se encher, os envios param.
