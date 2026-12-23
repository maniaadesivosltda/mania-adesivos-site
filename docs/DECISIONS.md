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
  Build simples para o GitHub Pages e só uma dependência (Vite). Mesmo padrão do projeto Quartzo.
- **22/12/2026 · Repositório `maniaadesivosltda/mania-adesivos-site`.**
  Nome pedido pelo cliente. O site fica em `https://maniaadesivosltda.github.io/mania-adesivos-site/`.
- **22/12/2026 · Checkout e orçamento pelo WhatsApp, sem pagamento on-line.**
  Pagamento exige gateway, conta e servidor; até lá o pedido vai montado para o WhatsApp e a equipe confirma valores e pagamento. O mock simulava pagamento; não foi copiado para não parecer cobrança real.
- **22/12/2026 · Catálogo local em `src/dados/catalogo.js`.**
  Sem banco ainda. As telas leem só por `src/servicos/catalogo.js`, para a troca pelo banco não mexer na interface.
- **22/12/2026 · Arquivo de arte não é enviado pelo site (por enquanto).**
  Site estático não tem onde guardar o arquivo. O cliente escolhe o arquivo (validado), o nome vai na mensagem e ele anexa no WhatsApp.

## Em aberto (aguardando aprovação)

- **Banco de dados: Supabase.**
  Postgres, login de clientes e regras de acesso (RLS) no banco. Funciona com site estático e serve ao app futuro.
- **Editor "crie sua arte": Fabric.js (licença MIT).**
  Biblioteca de desenho no navegador (texto, imagens, formas, camadas). Gera SVG, e o SVG vira PDF vetorial no próprio navegador com **jsPDF + svg2pdf.js** (ambos MIT).
  Pontos a validar: fontes precisam ser registradas no jsPDF para entrar no PDF; confirmar com a gráfica se o texto deve ir convertido em curvas. Alternativas avaliadas:
  - SVG-Edit (MIT): editor vetorial pronto, mas com interface antiga e difícil para cliente leigo.
  - Penpot (MPL-2.0): exige servidor próprio, incompatível com GitHub Pages.
  - Projetos "estilo Canva" de terceiros: alguns têm licenças com restrições (ex.: proibição de revenda); usar só como referência.
  O CorelDRAW não é código aberto; o equivalente livre é o Inkscape (desktop), que a equipe pode usar para abrir os SVG.
- **Armazenamento dos PDFs (local agora, Google Drive depois).**
  O código fala com um único módulo de armazenamento. Hoje esse módulo grava numa pasta local (só no desenvolvimento, fora do git). Depois, troca-se só esse módulo pelo do Drive.
  Drive: uma função do Supabase (Edge Function) envia o arquivo para uma pasta do Drive **da conta Google da Mania**, autenticada por OAuth. O token de acesso fica guardado como secret no Supabase, nunca no site. O link do arquivo é salvo no banco.
  Conta de serviço do Google não serve: ela não tem espaço próprio no Drive.
  Limite: 15 GB gratuitos, divididos entre Drive, Gmail e Fotos. Se encher, os envios param.
