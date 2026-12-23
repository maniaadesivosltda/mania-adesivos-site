# Editor "Crie sua arte"

Editor gráfico próprio, com ideias do CorelDRAW, Photoshop e Canva, em **modo simples** (cliente) e **modo avançado** (caneta, nós, operações entre formas, efeitos). Fases 1 a 7 implementadas na versão 0.7.0 (só local até publicar). Backup do editor anterior: branch `backup/antes-editor-corel` e tag `backup-antes-editor-corel`.

## 1. Interface

| Área | Conteúdo |
|---|---|
| **Topo** | Logo, nome da arte, desfazer/refazer, zoom, tela cheia, modo Simples/Avançado, tema, conta, Salvar, Exportar, Adicionar ao carrinho / Pedir orçamento. |
| **Barra de propriedades** | Muda com a seleção: X/Y/L/A em cm, proporção, rotação, espelhar, ordem, alinhar, distribuir; texto (fonte por categoria, pt, negrito, itálico, alinhamento, espaçamento, entrelinha, curvatura, converter em curvas); imagem; operações entre formas e nós (avançado). Sem seleção: grade, encaixe, selecionar tudo. |
| **Ferramentas** (esquerda) | Selecionar (V), Mão (H), Texto (T), Formas (F, 11 formas), Desenho livre (P), Caneta (B, avançado), Imagem (I). |
| **Painéis** (direita, recolhíveis) | Formato, Camadas, Cor, Corte, Efeitos (avançado), Imagem, Elementos e modelos, Pedido. A coluna recolhe; o estado fica no navegador. |
| **Status** | Tamanho, cursor em cm, conferência para impressão, salvamento. |
| **Outros** | Réguas em cm (zero na linha de corte), marca-d'água da Mania no fundo cinza (só na tela), aviso de tela cheia ao entrar, arrastar/colar imagens (arquivo, outra aba do navegador, Ctrl+V). Celular: arte em cima e painéis em gaveta. |

## 2. Módulos (`src/editor/`)

| Arquivo | Faz |
|---|---|
| `tela.js` | Núcleo Fabric: área, zoom, histórico, inserir, camadas, alinhar, geometria em cm, modelos. |
| `paineis.js`, `ferramentas.js`, `propriedades.js`, `camadas.js`, `reguas.js`, `guias.js`, `tela-cheia.js` | Interface. |
| `formato.js`, `medidas.js` | Produto, material, tamanho (prontos, personalizado, "Outro" → orçamento). |
| `formas.js`, `painel-cor.js`, `efeitos.js` | Formas, cor sólida/degradê/contorno, opacidade e sombra. |
| `fontes.js`, `texto.js` | 23 famílias OFL carregadas sob demanda; texto em curva e em curvas (opentype.js). |
| `contorno-corte.js` (puro), `corte.js` | Contorno de corte: máscara → dilatação → contorno suave, linha magenta `#ff00ff` marcada `corte`. |
| `caneta.js`, `vetores.js` | Caneta Bézier, edição de nós, unir/interseção/subtrair/excluir (paper.js). |
| `imagem.js` | Ajustes, recorte, remover fundo liso, vetorizar (imagetracerjs), imagem dentro de forma. |
| `conferencia.js` | Avisos de impressão: DPI < 150, margem de segurança, texto < 6 pt, contorno < 0,25 mm, fora da arte. Pergunta antes de pedir. |
| `importar.js` | PNG, JPG, WEBP, SVG, PDF/AI (pdf.js, página 1 como imagem), PSD (ag-psd, camadas), imagem de outra aba. CDR/EPS: mensagem para enviar à equipe. |
| `exportar.js` | PDF vetorial, SVG, PNG 300 DPI, PNG transparente, SVG só do corte; prévia com marca-d'água. |
| `biblioteca.js`, `modelos.js` | 5 modelos prontos, 40 ícones Lucide, simulação da arte na foto do produto. |

Bibliotecas pesadas (pdf.js, ag-psd, paper.js, opentype.js, imagetracerjs) carregam só quando usadas.

## 3. Proteção da exportação

- Sem login: o menu Exportar pede para entrar.
- Cliente logado: só **prévia com marca-d'água** (PNG ou PDF de imagem, 1600 px).
- Equipe (admin, Neia, Guilherme): arquivos de produção limpos (PDF vetorial, SVG, PNG, SVG do corte).
- No pedido com banco, o PDF limpo sobe direto para a equipe; sem banco (demonstração), o cliente baixa a prévia com marca-d'água.
- Limite: a regra roda no navegador. Quem entende de programação consegue contornar (o rascunho também fica no navegador). Proteção total exige gerar o arquivo no servidor.

## 4. Painel

Admin → **Produtos do editor**: aparece ou não no editor, tamanhos prontos e materiais com multiplicador do preço, tamanho personalizado (mín./máx.). Validação no painel (`servicos/produtos-editor.js`) e no banco (`salvar_produto_editor`).

## 5. Ainda não feito

- Linha de corte como cor especial ("CutContour") no PDF: hoje é magenta RGB dentro da arte e um SVG separado. Depende do formato da plotter da Mania.
- PDF com marcas de corte, CMYK nos vetores e perfis ICC.
- Conta-gotas, pincel com texturas e borracha.
- Remover fundo complexo (pessoas, objetos) com IA: a opção gratuita boa é AGPL; alternativa paga.
- Mockup com perspectiva na superfície real (hoje a arte vai por cima da foto do produto).
- Modelos e elementos cadastrados pela equipe no painel (hoje ficam no código).
- IA para gerar/editar imagem (serviço pago).
- Caixa de seleção do texto em curva cobre só a linha base (selecionar pelo painel Camadas).

## 6. Decisões em aberto (com o cliente)

1. **Preço da arte do editor:** material + serviço, com possível desconto; exibir no site ou só no WhatsApp ("Exibir preços" no painel).
2. **IA** e **remoção de fundo com IA:** serviço pago ou deixar de fora.
3. **Linha de corte:** nome da cor especial e formato que a plotter da Mania espera.
