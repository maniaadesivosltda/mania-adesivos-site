# Créditos e licenças de terceiros

## Fontes (pacotes `@fontsource-variable/*`)

- **Inter**, de Rasmus Andersson. SIL Open Font License 1.1.
- **Saira**, de Omnibus-Type. SIL Open Font License 1.1.

As fontes vêm do npm e são incluídas no build. A licença OFL permite o uso em sites e o empacotamento junto ao software.

## Fontes do editor (`public/fontes/editor/`)

Arquivos TTF do Google Fonts, com a licença de cada uma na mesma pasta. Vão embutidas no PDF gerado pelo editor, o que as licenças permitem.

- **Poppins** (Indian Type Foundry), **Anton** (Vernon Adams), **Bebas Neue** (Dharma Type), **Pacifico** (Vernon Adams), **Lobster** (Pablo Impallari): SIL Open Font License 1.1.
- **Lato**, **Kanit**, **Righteous**, **Archivo Black**, **Russo One**, **Black Ops One**, **Staatliches**, **Bungee**, **Titan One**, **Bangers**, **Alfa Slab One**, **Abril Fatface**, **Courgette**, **Great Vibes**, **Monoton** (cada autor no arquivo OFL-*.txt): SIL Open Font License 1.1.
- **Permanent Marker** (Font Diner), **Satisfy** e **Luckiest Guy** (Astigmatic): Apache License 2.0.

## Bibliotecas do editor (npm)

- **Fabric.js** (MIT): desenho no navegador.
- **jsPDF** (MIT) e **svg2pdf.js** (MIT): geração do PDF vetorial.
- **pdf.js** (`pdfjs-dist`, Apache-2.0, Mozilla): abrir PDF e AI no editor (1ª página como imagem).
- **ag-psd** (MIT): abrir PSD no editor (camadas visíveis como imagens).
- **opentype.js** (MIT): converter texto em curvas e exportar texto em arco como contorno.
- **paper.js** (MIT): unir, interseção, subtrair e excluir sobreposição de formas no editor.
- **imagetracerjs** (Unlicense, domínio público): vetorizar imagens no editor.
- **lucide-static** (ISC): só no desenvolvimento, fonte dos ícones copiados para o sprite.

## Animações (npm)

- **Motion** (https://motion.dev, MIT, gratuita): montagem da página, revelar ao rolar e troca dos banners. Pesquisadas e não usadas: GSAP (gratuita, mas com licença própria da Webflow, não MIT), anime.js (MIT) e Embla Carousel (MIT). Nenhuma delas cobra.

## Ícones (`src/icones/sprite.svg`)

- **Lucide** (https://lucide.dev): ícones de interface (busca, carrinho, relógio, etc.). Licença ISC:

  > ISC License — Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.
  >
  > Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.
  >
  > THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

- **Simple Icons** (https://simpleicons.org): logos do WhatsApp, Instagram e Google Maps. Licença CC0 1.0.
- **"G" colorido do Google** (botão "Continuar com Google" e avaliações): marca do Google, usada conforme as diretrizes de botões de login do Google, sem alterações.
  As marcas pertencem aos seus donos (Meta e Google). Elas aparecem só para indicar os canais de contato da Mania, sem sugerir parceria.

## Imagens

- `public/img/produtos/` e `public/img/trabalhos/`: ilustrações fornecidas pelo cliente (23/12/2026), convertidas para WebP. Devem ser trocadas por fotos reais da Mania quando houver.
- `public/img/equipe/`: fotos da equipe, fornecidas pelo cliente (23/12/2026).
- `public/img/parceiros/quartzo/`: logo e foto da Quartzo Studio, parceira de impressão 3D, vindas do projeto da própria Quartzo (mesmo desenvolvedor), usadas para divulgá-la.
- `public/img/parceiros/mercado-livre.webp` e `shopee.webp`: marcas do Mercado Livre e da Shopee, usadas só para indicar a loja da Quartzo nesses sites (uso de identificação, sem relação de patrocínio).
- Ícone `i-info` (Lucide, ISC), como os demais do sprite.
- Ícones do orçamento (`src/config/icones-orcamento.js`: serviços, partes e tipos de veículo): desenhados para o site, sem licença de terceiros.
- `public/img/email/mapa-loja.jpg`: mapa da loja montado com tiles do OpenStreetMap. Dados © colaboradores do OpenStreetMap, licença ODbL (https://www.openstreetmap.org/copyright); o crédito aparece na própria imagem. Gerado uma vez por `scripts/gerar-mapa-email.js` (uso leve, conforme a política de tiles do OSM).
- `public/img/email/produtos/`: cópias em JPG das imagens de `public/img/produtos/`, para os e-mails.
- `public/img/marca/`: logo da Mania Adesivos e variações (`logo-claro.webp`, ícones, imagem de compartilhamento), propriedade do cliente.
