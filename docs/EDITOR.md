# Editor "Crie sua arte" — planejamento técnico

Situação: **proposta em discussão** (nada daqui foi implementado, salvo onde indicado). Objetivo: evoluir o editor atual para um editor gráfico próprio, com ideias do CorelDRAW, Photoshop e Canva, em **modo simples** (cliente iniciante) e **modo avançado** (profissional/equipe).

## 1. O que existe hoje

- `criar-arte/` + `src/paginas/criar-arte.js`: duas barras laterais fixas (formato, ferramentas, fundo / selecionado, pedido).
- `src/editor/tela.js` (Fabric.js 6): fundo, guias de corte (sangria 2 mm) e segurança (2 mm), texto, retângulo, círculo, imagem (SVG continua vetorial), duplicar, ordenar, centralizar, desfazer.
- `src/editor/exportar.js` (jsPDF + svg2pdf): PDF vetorial no tamanho final com sangria e fontes embutidas.
- `src/editor/fontes.js`: fontes TTF locais (licenças em `public/fontes/editor/`).
- Salvar na conta (tabela `artes`) ou rascunho no navegador; vai ao carrinho com o PDF enviado.
- Pronto e ainda não ligado à página: desfazer/**refazer** e lista de elementos em `tela.js`, seletor de cor sempre aberto (`componentes/seletor-cor.js`, `utils/cor.js`).
- No banco (0.6.2): tamanho personalizado por produto (`produtos.tamanho_livre`, preço a combinar), `produtos.no_editor`, `salvar_produto_editor` e a chave "Exibir preços no site".

Limitações: a lateral concentra informação demais; sem réguas, camadas, alinhamento, contorno de corte, ajustes de imagem e validação de impressão.

## 2. Interface proposta (estilo Corel/Photoshop)

| Área | Conteúdo |
|---|---|
| **Topo** | Logo, nome da arte, desfazer/refazer, zoom (%, ajustar à tela), modo Simples/Avançado, Salvar, Exportar (PDF/PNG/SVG), Adicionar ao carrinho / Pedir orçamento. |
| **Barra de propriedades** (abaixo do topo, muda conforme a seleção) | Posição X/Y e L × A **em cm**, rotação, espelhar; para texto: fonte, tamanho, negrito, alinhamento, espaçamento; cor de preenchimento e contorno. |
| **Caixa de ferramentas** (coluna estreita à esquerda, só ícones) | Selecionar, Texto, Formas (submenu), Desenho livre, Caneta (avançado), Imagem, Recortar, Conta-gotas, Mão/Zoom. |
| **Painéis recolhíveis** (à direita, com seta para abrir/fechar, como os "dockers" do Corel) | Formato (produto, material, tamanho — cartões no estilo do orçamento), Camadas, Cor (seletor sempre aberto), Pedido/valores. A coluna inteira recolhe para uma faixa de ícones. |
| **Barra de status** (rodapé) | Tamanho real, posição do cursor em cm, zoom, aviso de qualidade (DPI baixo, fora da margem). |
| **Celular** | Arte em cima; ferramentas numa barra inferior; painéis abrem como "gaveta" de baixo para cima. Modo avançado só em telas grandes. |

**Modo simples:** formato, texto, formas básicas, imagens, cores, camadas simples, modelos prontos. **Modo avançado:** caneta, nós, booleanas, contorno de corte, ajustes de imagem, réguas e guias, CMYK.

## 3. Viabilidade e bibliotecas (sem custo)

| Recurso | Viável no navegador? | Como / biblioteca | Licença |
|---|---|---|---|
| Camadas, grupo, bloqueio, ordem, multi-seleção, alinhar, distribuir, espelhar, girar | Sim | Fabric.js (já usado) | MIT |
| Réguas, guias, grade, encaixe inteligente, zoom | Sim | Código próprio sobre o Fabric | — |
| Formas, desenho livre, Bézier e edição de nós | Sim (nós: médio/alto) | Fabric (`Path`, `PencilBrush`) + edição de nós própria | MIT |
| União, interseção, subtração, recorte de vetores | Sim | **paper.js** (operações booleanas) | MIT |
| Contorno de corte (offset do contorno para adesivo recortado) | Sim | **Clipper2** (offset de polígonos) | Boost |
| Vetorizar imagem | Sim, qualidade média | **imagetracerjs** | Unlicense. (Potrace é GPL: evitar) |
| Texto: fontes, espaçamento, entrelinha | Sim | Fabric + fontes OFL locais | OFL |
| Texto em curva e converter em curvas | Sim | **opentype.js** (contornos das letras) | MIT |
| Degradê, transparência, sombra, contorno | Sim | Fabric | MIT |
| Recorte e máscara de imagem | Sim | Fabric `clipPath` | MIT |
| Brilho, contraste, saturação, exposição, nitidez | Sim | Filtros do Fabric (WebGL) | MIT |
| Remover fundo | Fundo liso: sim (varinha mágica própria). Fundo complexo com IA: avaliar | `@imgly/background-removal` é **AGPL** (evitar); MediaPipe (Apache) só recorta pessoas | — |
| Pincel, borracha, conta-gotas | Sim | Fabric brushes; conta-gotas nativo (EyeDropper) com alternativa no canvas | MIT |
| Histórico e salvamento automático | Sim (parcial pronto) | `tela.js` + rascunho/conta | — |
| Importar PNG, JPG, WebP, SVG | Sim (já existe) | — | — |
| Importar PDF / AI | Sim como imagem; vetor editável é limitado | **pdf.js** (AI moderno é PDF por dentro) | Apache-2.0 |
| Importar PSD | Sim (camadas viram imagens) | **ag-psd** | MIT |
| Importar CDR e EPS | **Não** no navegador (sem biblioteca aberta confiável) | Cliente envia o arquivo e a equipe converte | — |
| Exportar PDF com sangria, marcas e linha de corte | Sim | jsPDF + svg2pdf (já usado); linha de corte como cor especial "CutContour" | MIT |
| Exportar PNG transparente alta resolução e SVG | Sim | Fabric (`toDataURL` com multiplicador, `toSVG`) | MIT |
| mm / cm / m, DPI, sangria, segurança | Sim (cm e sangria prontos) | `editor/medidas.js` | — |
| CMYK | Parcial: cores vetoriais em CMYK no PDF; imagens continuam RGB | jsPDF aceita CMYK em vetores | — |
| Perfis ICC | Pesado no navegador | lcms2 em WebAssembly (MIT), ou conversão no servidor depois | MIT |
| Validação antes de imprimir | Sim | Regras próprias: DPI da imagem no tamanho real, objeto fora da margem, texto pequeno, traço fino, fundo sem sangria | — |
| Simulação (mockup) em adesivo, banner, placa, veículo | Sim (2D com perspectiva) | Fotos de produto + transformação no canvas | — |
| Biblioteca de ícones, elementos e modelos | Sim | Lucide (ISC, já usado) + modelos criados pela equipe no painel | ISC |
| Gerar/editar imagem por IA | Só com serviço externo **pago** | API de imagem (custo por uso) — decisão do cliente | — |

Peso: cada ferramenta grande (paper.js, pdf.js, imagetracer, opentype) carrega **só quando usada** (import dinâmico), para o editor continuar abrindo rápido.

## 4. Fases (prioridade × complexidade)

| Fase | Entrega | Complexidade |
|---|---|---|
| **1. Interface nova** | Layout do item 2 (topo, barra de propriedades, ferramentas, painéis recolhíveis, status), modo simples/avançado, camadas (selecionar, ocultar, bloquear, renomear, arrastar), desfazer/refazer, seletor de cor aberto, formato em cartões com tamanho personalizado e "Outro" → orçamento, zoom e réguas em cm, salvamento automático | Média |
| **2. Objetos** | Multi-seleção, alinhar/distribuir, agrupar, espelhar, X/Y/L/A em cm, rotação, guias e encaixe, grade, mais formas (estrela, polígono, linha, seta, balão), contorno, transparência, sombra, degradê | Média |
| **3. Texto** | Biblioteca de fontes OFL (embutidas no PDF), espaçamento, entrelinha, texto em curva, converter em curvas | Média |
| **4. Corte e vetores** | Contorno de corte automático (essencial para adesivo recortado), desenho livre, caneta Bézier, nós, booleanas, linha de corte no PDF | Alta |
| **5. Imagens** | Recorte, máscara, ajustes (brilho, contraste…), remover fundo liso, vetorização, conta-gotas, pincel e borracha | Média/alta |
| **6. Pré-impressão** | Validação automática com relatório antes do carrinho, exportação PNG/SVG, PDF com marcas, CMYK nos vetores, importação PDF/AI/PSD | Média/alta |
| **7. Vitrine** | Mockups (adesivo, banner, placa, veículo), modelos editáveis e elementos cadastrados no painel | Média |
| **8. Opcional** | IA (gerar/editar imagem), perfis ICC | Alta / custo |

Integração em todas as fases: tamanhos e materiais vêm do painel (`salvar_produto_editor`, falta a tela no painel), o pedido leva PDF + prévia, e o painel da equipe mostra a prévia e o PDF no pedido.

## 5. Decisões em aberto (com o cliente)

1. **Preço da arte do editor:** material + serviço (impressão, corte), com possível desconto; exibir no site ou só no WhatsApp (chave "Exibir preços" já existe).
2. **IA:** usar serviço pago (custo por imagem) ou deixar de fora.
3. **Remoção de fundo com IA:** a opção gratuita boa é AGPL (obriga abrir o código do site); alternativa é só fundo liso, ou serviço pago.
4. **CDR/EPS:** aceitar como "enviar arquivo à equipe" em vez de abrir no editor.
5. **Linha de corte:** nome da cor especial e formato esperados pela plotter de recorte da Mania (ex.: "CutContour" no PDF).
