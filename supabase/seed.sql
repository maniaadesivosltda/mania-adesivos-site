-- GERADO por scripts/gerar-seed.js a partir de src/dados/catalogo.js. Não editar à mão.

insert into public.categorias (id, nome, nome_longo, imagem, ordem) values
  ('adesivos', 'Adesivos', 'Adesivos personalizados', 'img/produtos/adesivos.webp', 0),
  ('rotulos', 'Rótulos', 'Rótulos e etiquetas', 'img/produtos/rotulos.webp', 1),
  ('banners', 'Banners', 'Banners e faixas', 'img/produtos/banner.webp', 2),
  ('placas', 'Placas', 'Placas e sinalização', 'img/produtos/placa.webp', 3),
  ('impressao', 'Impressão', 'Impressão digital', 'img/produtos/vinil-impresso.webp', 4),
  ('automotivo', 'Automotivo', 'Personalização automotiva', 'img/produtos/automotivo.webp', 5),
  ('toldos', 'Toldos', 'Toldos e lonas', 'img/produtos/toldo.webp', 6);

insert into public.produtos (id, categoria_id, nome, descricao, detalhes, preco_base, unidade, imagem, prazo, ordem) values
  ('adesivos-personalizados', 'adesivos', 'Adesivos personalizados', 'Vinil com recorte no formato da sua arte, para marcas, brindes, embalagens e vitrines.', array['Vinil adesivo com impressão em alta definição', 'Recorte eletrônico no contorno da arte', 'Para superfícies lisas, internas ou externas']::text[], 29.9, 'kit com 50 unidades', 'img/produtos/adesivos.webp', 'A combinar', 0),
  ('rotulos-etiquetas', 'rotulos', 'Rótulos e etiquetas', 'Identificação para potes, frascos, sacolas e caixas, no tamanho que o seu produto pede.', array['Papel adesivo ou vinil', 'Ideal para alimentos, cosméticos e artesanato', 'Vinil indicado para contato com umidade']::text[], 39.9, 'kit com 100 unidades', 'img/produtos/rotulos.webp', 'A combinar', 1),
  ('banner-personalizado', 'banners', 'Banner personalizado', 'Divulgação em lona para fachadas, eventos, feiras e pontos de venda.', array['Lona com impressão digital colorida', 'Acabamento com bastão e cordão ou ilhós', 'Resistente para uso interno e externo']::text[], 49.9, 'unidade', 'img/produtos/banner.webp', 'A combinar', 2),
  ('faixa-lona', 'banners', 'Faixa em lona', 'Grande formato para inaugurações, promoções e comunicados de longe.', array['Lona com impressão digital', 'Ilhós para fixação', 'Opção reforçada para áreas com vento']::text[], 59.9, 'unidade', 'img/produtos/faixa.webp', 'A combinar', 3),
  ('placa-personalizada', 'placas', 'Placa personalizada', 'Sinalização e identificação para empresas, condomínios e comércios.', array['PVC para uso interno ou ACM para mais durabilidade', 'Impressão ou adesivo aplicado', 'Furação para fixação sob consulta']::text[], 34.9, 'unidade', 'img/produtos/placa.webp', 'A combinar', 4),
  ('vinil-impresso', 'impressao', 'Vinil impresso', 'Impressão digital em vinil para decoração, vitrines, paredes e móveis.', array['Vendido por metro quadrado', 'Laminação opcional para mais proteção', 'Aplicação sob orçamento']::text[], 54.9, 'unidade de 1 m²', 'img/produtos/vinil-impresso.webp', 'A combinar', 5),
  ('adesivo-automotivo', 'automotivo', 'Adesivo automotivo', 'Faixas, frisos e detalhes em vinil para carros, motos e utilitários.', array['Vinil próprio para uso externo', 'Recorte no desenho da arte', 'Aplicação na gráfica sob consulta']::text[], 24.9, 'kit', 'img/produtos/automotivo.webp', 'A combinar', 6),
  ('lona-toldo', 'toldos', 'Lona para toldo', 'Lona personalizada para renovar a fachada sem trocar a estrutura.', array['Vendida por metro quadrado', 'Impressão da marca na lona', 'Instalação cobrada à parte']::text[], 89.9, 'unidade de 1 m²', 'img/produtos/toldo.webp', 'A combinar', 7);

insert into public.produto_opcoes (produto_id, tipo, nome, fator, ordem) values
  ('adesivos-personalizados', 'tamanho', '5 × 5 cm', 1, 0),
  ('adesivos-personalizados', 'tamanho', '8 × 8 cm', 1.6, 1),
  ('adesivos-personalizados', 'tamanho', '10 × 10 cm', 2, 2),
  ('adesivos-personalizados', 'acabamento', 'Vinil brilho', 1, 0),
  ('adesivos-personalizados', 'acabamento', 'Vinil fosco', 1.12, 1),
  ('adesivos-personalizados', 'acabamento', 'Vinil laminado', 1.3, 2),
  ('rotulos-etiquetas', 'tamanho', '4 × 4 cm', 1, 0),
  ('rotulos-etiquetas', 'tamanho', '5 × 7 cm', 1.5, 1),
  ('rotulos-etiquetas', 'tamanho', '8 × 10 cm', 2, 2),
  ('rotulos-etiquetas', 'acabamento', 'Papel adesivo', 1, 0),
  ('rotulos-etiquetas', 'acabamento', 'Vinil brilho', 1.3, 1),
  ('rotulos-etiquetas', 'acabamento', 'Vinil fosco', 1.4, 2),
  ('banner-personalizado', 'tamanho', '60 × 90 cm', 1, 0),
  ('banner-personalizado', 'tamanho', '80 × 120 cm', 1.5, 1),
  ('banner-personalizado', 'tamanho', '100 × 150 cm', 2.2, 2),
  ('banner-personalizado', 'acabamento', 'Lona com bastão e cordão', 1, 0),
  ('banner-personalizado', 'acabamento', 'Lona com ilhós', 1.1, 1),
  ('faixa-lona', 'tamanho', '100 × 50 cm', 1, 0),
  ('faixa-lona', 'tamanho', '200 × 70 cm', 2, 1),
  ('faixa-lona', 'tamanho', '300 × 100 cm', 3.8, 2),
  ('faixa-lona', 'acabamento', 'Lona com ilhós', 1, 0),
  ('faixa-lona', 'acabamento', 'Lona reforçada', 1.2, 1),
  ('placa-personalizada', 'tamanho', '20 × 30 cm', 1, 0),
  ('placa-personalizada', 'tamanho', '40 × 60 cm', 2.2, 1),
  ('placa-personalizada', 'tamanho', '60 × 90 cm', 4, 2),
  ('placa-personalizada', 'acabamento', 'PVC', 1, 0),
  ('placa-personalizada', 'acabamento', 'ACM', 1.8, 1),
  ('vinil-impresso', 'tamanho', '1 m²', 1, 0),
  ('vinil-impresso', 'tamanho', '2 m²', 2, 1),
  ('vinil-impresso', 'tamanho', '3 m²', 3, 2),
  ('vinil-impresso', 'acabamento', 'Vinil brilho', 1, 0),
  ('vinil-impresso', 'acabamento', 'Vinil fosco', 1.15, 1),
  ('vinil-impresso', 'acabamento', 'Vinil com laminação', 1.4, 2),
  ('adesivo-automotivo', 'tamanho', 'Pequeno', 1, 0),
  ('adesivo-automotivo', 'tamanho', 'Médio', 1.6, 1),
  ('adesivo-automotivo', 'tamanho', 'Grande', 2.5, 2),
  ('adesivo-automotivo', 'acabamento', 'Vinil brilho', 1, 0),
  ('adesivo-automotivo', 'acabamento', 'Vinil fosco', 1.15, 1),
  ('lona-toldo', 'tamanho', '1 m²', 1, 0),
  ('lona-toldo', 'tamanho', '2 m²', 2, 1),
  ('lona-toldo', 'tamanho', '3 m²', 3, 2),
  ('lona-toldo', 'acabamento', 'Lona padrão', 1, 0),
  ('lona-toldo', 'acabamento', 'Lona reforçada', 1.25, 1);

insert into public.opcoes_arte (nome, taxa, so_editor, ordem) values
  ('Tenho arte pronta (PDF vetorial)', 0, false, 0),
  ('Enviarei depois', 0, false, 1),
  ('Preciso de criação da arte', 0, false, 2),
  ('Criei no editor do site', 5, true, 3);

insert into public.servicos (id, titulo, descricao, imagem, ordem) values
  ('plotagem-veiculos', 'Plotagem de veículos', 'Envelopamento total ou parcial e identificação de frotas.', 'img/trabalhos/plotagem-veiculo.webp', 0),
  ('fachadas-sinalizacao', 'Fachadas e sinalização', 'Letreiros, placas, vitrines e comunicação da sua loja.', 'img/trabalhos/fachada.webp', 1),
  ('impressao-aplicacao', 'Impressão e aplicação', 'Grande formato com aplicação feita pela nossa equipe.', 'img/trabalhos/impressao-grande-formato.webp', 2),
  ('toldos', 'Toldos', 'Lonas personalizadas e renovação de toldos.', 'img/produtos/toldo.webp', 3);

insert into public.portfolio (titulo, servico, imagem, ordem) values
  ('Projetos automotivos', 'Plotagem de veículos', 'img/trabalhos/plotagem-veiculo.webp', 0),
  ('Comunicação de fachadas', 'Fachadas e sinalização', 'img/trabalhos/fachada.webp', 1),
  ('Impressão e acabamento', 'Impressão e aplicação', 'img/trabalhos/impressao-grande-formato.webp', 2),
  ('Adesivos recortados', 'Projeto personalizado', 'img/trabalhos/adesivos-destaque.webp', 3),
  ('Bandeiras e displays', 'Projeto personalizado', 'img/trabalhos/bandeiras-display.webp', 4),
  ('Aplicação de vinil', 'Impressão e aplicação', 'img/trabalhos/aplicacao-vinil.webp', 5);

insert into public.destaques (chamada, titulo, titulo_destaque, texto, imagem, botao, destino, ordem) values
  ('Gráfica & comunicação visual', 'Sua marca.', 'Em todo lugar.', 'Adesivos, impressos e comunicação visual personalizados para sua empresa, seu veículo ou seu próximo projeto.', 'img/trabalhos/aplicacao-vinil.webp', 'Comprar produtos', 'todos', 0),
  ('Adesivos personalizados', 'Cole sua ideia.', 'Deixe sua marca.', 'Rótulos, etiquetas, adesivos e vinis. Escolha o produto, personalize e envie sua arte.', 'img/trabalhos/adesivos-destaque.webp', 'Ver adesivos', 'adesivos', 1),
  ('Projetos sob medida', 'Transforme seu', 'espaço.', 'Fachadas, placas, plotagem e aplicações para a sua empresa.', 'img/trabalhos/fachada.webp', 'Ver serviços', 'servicos', 2);

insert into public.funcionarios (id, nome, cargo, foto, apresentacao, ordem) values
  ('neia', 'Neia', 'Atendimento e criação', 'img/equipe/neia.webp', 'Recebe o seu pedido, ajuda a escolher o material certo e cuida da arte para que tudo saia como você imaginou.', 0),
  ('guilherme', 'Guilherme', 'Produção e instalação', 'img/equipe/guilherme.webp', 'Cuida da plotagem de veículos, das fachadas e das aplicações, do corte do vinil até a instalação no local.', 1);

insert into public.areas (id, nome, grupo, categoria_id, responsavel, ordem) values
  ('adesivos', 'Adesivos personalizados', 'loja', 'adesivos', 'neia', 0),
  ('rotulos', 'Rótulos e etiquetas', 'loja', 'rotulos', 'neia', 1),
  ('banners', 'Banners e faixas', 'loja', 'banners', 'neia', 2),
  ('impressao', 'Impressão digital', 'loja', 'impressao', 'neia', 3),
  ('placas', 'Placas e sinalização', 'loja', 'placas', 'guilherme', 4),
  ('automotivo', 'Personalização automotiva', 'loja', 'automotivo', 'guilherme', 5),
  ('toldos-loja', 'Toldos e lonas', 'loja', 'toldos', 'guilherme', 6),
  ('plotagem-veiculos', 'Plotagem de veículos', 'sob-medida', null, 'guilherme', 7),
  ('envelopamento', 'Envelopamento de carros, móveis e eletrodomésticos', 'sob-medida', null, 'guilherme', 8),
  ('fachadas-sinalizacao', 'Fachadas e sinalização', 'sob-medida', null, 'guilherme', 9),
  ('vitrines', 'Adesivação de vitrines e vidros', 'sob-medida', null, 'guilherme', 10),
  ('impressao-aplicacao', 'Impressão e aplicação', 'sob-medida', null, 'guilherme', 11),
  ('toldos', 'Toldos', 'sob-medida', null, 'guilherme', 12),
  ('interiores', 'Comunicação visual de interiores (paredes, quadros)', 'sob-medida', null, 'neia', 13),
  ('displays', 'Bandeiras, wind banners e displays', 'sob-medida', null, 'neia', 14),
  ('impressos', 'Cartões, panfletos e impressos', 'sob-medida', null, 'neia', 15),
  ('criacao-arte', 'Criação de arte e identidade visual', 'sob-medida', null, 'neia', 16),
  ('projeto-personalizado', 'Projeto personalizado', 'sob-medida', null, null, 17);
