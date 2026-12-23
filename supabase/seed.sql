-- GERADO por scripts/gerar-seed.js a partir de src/dados/catalogo.js. Não editar à mão.

insert into public.categorias (id, nome, nome_longo, imagem, ordem) values
  ('adesivos', 'Adesivos', 'Adesivos personalizados', 'img/produtos/adesivos.webp', 0),
  ('rotulos', 'Rótulos', 'Rótulos e etiquetas', 'img/produtos/rotulos.webp', 1),
  ('banners', 'Banners', 'Banners e faixas', 'img/produtos/banner.webp', 2),
  ('placas', 'Placas', 'Placas e sinalização', 'img/produtos/placa.webp', 3),
  ('impressao', 'Impressão', 'Impressão digital', 'img/produtos/vinil-impresso.webp', 4),
  ('automotivo', 'Automotivo', 'Personalização automotiva', 'img/produtos/automotivo.webp', 5),
  ('toldos', 'Toldos', 'Toldos e lonas', 'img/produtos/toldo.webp', 6);

insert into public.produtos (id, categoria_id, nome, descricao, detalhes, preco_base, unidade, imagem, prazo, ordem, no_editor, tamanho_livre) values
  ('adesivos-personalizados', 'adesivos', 'Adesivos personalizados', 'Vinil com recorte no formato da sua arte, para marcas, brindes, embalagens e vitrines.', array['Vinil adesivo com impressão em alta definição', 'Recorte eletrônico no contorno da arte', 'Para superfícies lisas, internas ou externas']::text[], 29.9, 'kit com 50 unidades', 'img/produtos/adesivos.webp', 'A combinar', 0, true, '{"minimo":2,"maximo":100}'::jsonb),
  ('rotulos-etiquetas', 'rotulos', 'Rótulos e etiquetas', 'Identificação para potes, frascos, sacolas e caixas, no tamanho que o seu produto pede.', array['Papel adesivo ou vinil', 'Ideal para alimentos, cosméticos e artesanato', 'Vinil indicado para contato com umidade']::text[], 39.9, 'kit com 100 unidades', 'img/produtos/rotulos.webp', 'A combinar', 1, true, '{"minimo":2,"maximo":30}'::jsonb),
  ('banner-personalizado', 'banners', 'Banner personalizado', 'Divulgação em lona para fachadas, eventos, feiras e pontos de venda.', array['Lona com impressão digital colorida', 'Acabamento com bastão e cordão ou ilhós', 'Resistente para uso interno e externo']::text[], 49.9, 'unidade', 'img/produtos/banner.webp', 'A combinar', 2, true, '{"minimo":30,"maximo":300}'::jsonb),
  ('faixa-lona', 'banners', 'Faixa em lona', 'Grande formato para inaugurações, promoções e comunicados de longe.', array['Lona com impressão digital', 'Ilhós para fixação', 'Opção reforçada para áreas com vento']::text[], 59.9, 'unidade', 'img/produtos/faixa.webp', 'A combinar', 3, true, '{"minimo":50,"maximo":500}'::jsonb),
  ('placa-personalizada', 'placas', 'Placa personalizada', 'Sinalização e identificação para empresas, condomínios e comércios.', array['PVC para uso interno ou ACM para mais durabilidade', 'Impressão ou adesivo aplicado', 'Furação para fixação sob consulta']::text[], 34.9, 'unidade', 'img/produtos/placa.webp', 'A combinar', 4, true, '{"minimo":10,"maximo":200}'::jsonb),
  ('vinil-impresso', 'impressao', 'Vinil impresso', 'Impressão digital em vinil para decoração, vitrines, paredes e móveis.', array['Vendido por metro quadrado', 'Laminação opcional para mais proteção', 'Aplicação sob orçamento']::text[], 54.9, 'unidade de 1 m²', 'img/produtos/vinil-impresso.webp', 'A combinar', 5, true, '{"minimo":10,"maximo":300}'::jsonb),
  ('adesivo-automotivo', 'automotivo', 'Adesivo automotivo', 'Faixas, frisos e detalhes em vinil para carros, motos e utilitários.', array['Vinil próprio para uso externo', 'Recorte no desenho da arte', 'Aplicação na gráfica sob consulta']::text[], 24.9, 'kit', 'img/produtos/automotivo.webp', 'A combinar', 6, true, '{"minimo":5,"maximo":200}'::jsonb),
  ('lona-toldo', 'toldos', 'Lona para toldo', 'Lona personalizada para renovar a fachada sem trocar a estrutura.', array['Vendida por metro quadrado', 'Impressão da marca na lona', 'Instalação cobrada à parte']::text[], 89.9, 'unidade de 1 m²', 'img/produtos/toldo.webp', 'A combinar', 7, true, '{"minimo":50,"maximo":500}'::jsonb);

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

insert into public.areas (id, nome, grupo, categoria_id, responsavel, ordem, icone, orcamento) values
  ('adesivos', 'Adesivos personalizados', 'loja', 'adesivos', 'neia', 0, 'outro', '{}'::jsonb),
  ('rotulos', 'Rótulos e etiquetas', 'loja', 'rotulos', 'neia', 1, 'outro', '{}'::jsonb),
  ('banners', 'Banners e faixas', 'loja', 'banners', 'neia', 2, 'outro', '{}'::jsonb),
  ('impressao', 'Impressão digital', 'loja', 'impressao', 'neia', 3, 'outro', '{}'::jsonb),
  ('placas', 'Placas e sinalização', 'loja', 'placas', 'guilherme', 4, 'outro', '{}'::jsonb),
  ('automotivo', 'Personalização automotiva', 'loja', 'automotivo', 'guilherme', 5, 'outro', '{}'::jsonb),
  ('toldos-loja', 'Toldos e lonas', 'loja', 'toldos', 'guilherme', 6, 'outro', '{}'::jsonb),
  ('plotagem-veiculos', 'Plotagem de veículos', 'sob-medida', null, 'guilherme', 7, 'plotagem', '{"categorias":{"rotulo":"Tipo de veículo","opcoes":[{"nome":"Hatch","icone":"veiculo-hatch"},{"nome":"Sedã","icone":"veiculo-sedan"},{"nome":"SUV","icone":"veiculo-suv"},{"nome":"Picape","icone":"veiculo-picape"},{"nome":"Van / utilitário","icone":"veiculo-van"},{"nome":"Caminhão","icone":"veiculo-caminhao"},{"nome":"Moto","icone":"veiculo-moto"}]},"partes":[{"nome":"Veículo inteiro (plotagem total)","icone":"carro-inteiro","tamanhos":[]},{"nome":"Portas","icone":"carro-porta","tamanhos":[{"nome":"Logo pequena","largura":30,"altura":20},{"nome":"Logo média","largura":50,"altura":30},{"nome":"Porta inteira","largura":110,"altura":60}]},{"nome":"Lateral","icone":"carro-lateral","tamanhos":[{"nome":"Faixa lateral","largura":200,"altura":30},{"nome":"Lateral de carro","largura":400,"altura":80},{"nome":"Lateral de van","largura":500,"altura":150}]},{"nome":"Capô","icone":"carro-capo","tamanhos":[{"nome":"Logo no capô","largura":50,"altura":30},{"nome":"Capô inteiro","largura":140,"altura":110}]},{"nome":"Frente / para-choque","icone":"carro-frente","tamanhos":[{"nome":"Adesivo de para-choque","largura":29,"altura":8},{"nome":"Frente inteira","largura":170,"altura":60}]},{"nome":"Traseira","icone":"carro-traseira","tamanhos":[{"nome":"Logo pequena","largura":30,"altura":20},{"nome":"Tampa traseira","largura":120,"altura":60},{"nome":"Portas traseiras de van","largura":150,"altura":120}]},{"nome":"Vidro traseiro (perfurado)","icone":"carro-vidro","tamanhos":[{"nome":"Vidro de hatch","largura":110,"altura":45},{"nome":"Vidro de sedã","largura":120,"altura":50},{"nome":"Vidros de van","largura":120,"altura":80}]},{"nome":"Teto","icone":"carro-teto","tamanhos":[{"nome":"Teto de carro","largura":140,"altura":120},{"nome":"Teto de van","largura":300,"altura":170}]}],"quantidade":{"rotulo":"Quantos veículos","opcoes":[1,2,3,5,10],"minimo":1,"maximo":200},"extra":{"rotulo":"Modelo e ano","exemplo":"Ex.: Fiat Fiorino 2020, branca"}}'::jsonb),
  ('envelopamento', 'Envelopamento de carros, móveis e eletrodomésticos', 'sob-medida', null, 'guilherme', 8, 'envelopamento', '{"categorias":{"rotulo":"O que vai envelopar","opcoes":[{"nome":"Hatch","icone":"veiculo-hatch"},{"nome":"Sedã","icone":"veiculo-sedan"},{"nome":"SUV","icone":"veiculo-suv"},{"nome":"Picape","icone":"veiculo-picape"},{"nome":"Van / utilitário","icone":"veiculo-van"},{"nome":"Caminhão","icone":"veiculo-caminhao"},{"nome":"Moto","icone":"veiculo-moto"},{"nome":"Móvel","icone":"movel"},{"nome":"Eletrodoméstico","icone":"eletrodomestico"}]},"partes":[{"nome":"Envelopamento total","icone":"carro-inteiro","tamanhos":[]},{"nome":"Capô","icone":"carro-capo","tamanhos":[{"nome":"Capô inteiro","largura":140,"altura":110}]},{"nome":"Teto","icone":"carro-teto","tamanhos":[{"nome":"Teto de carro","largura":140,"altura":120}]},{"nome":"Retrovisores","icone":"carro-frente","tamanhos":[{"nome":"Par de retrovisores","largura":25,"altura":15}]},{"nome":"Móvel","icone":"movel","tamanhos":[{"nome":"Porta de armário","largura":60,"altura":40},{"nome":"Bancada","largura":120,"altura":60},{"nome":"Guarda-roupa (frente)","largura":180,"altura":200}]},{"nome":"Eletrodoméstico","icone":"eletrodomestico","tamanhos":[{"nome":"Frigobar","largura":85,"altura":50},{"nome":"Geladeira simples","largura":150,"altura":60},{"nome":"Geladeira duplex","largura":180,"altura":70},{"nome":"Micro-ondas","largura":50,"altura":30}]}],"extra":{"rotulo":"Modelo / cor desejada","exemplo":"Ex.: Onix 2022, preto fosco"}}'::jsonb),
  ('fachadas-sinalizacao', 'Fachadas e sinalização', 'sob-medida', null, 'guilherme', 9, 'fachada', '{"partes":[{"nome":"Fachada em lona","icone":"fachada","tamanhos":[{"nome":"Pequena","largura":300,"altura":80},{"nome":"Média","largura":400,"altura":100},{"nome":"Grande","largura":600,"altura":120}]},{"nome":"Letreiro (ACM)","icone":"letreiro","tamanhos":[{"nome":"Pequeno","largura":300,"altura":80},{"nome":"Grande","largura":500,"altura":100}]},{"nome":"Placa","icone":"placa","tamanhos":[{"nome":"Pequena","largura":60,"altura":40},{"nome":"Média","largura":100,"altura":60},{"nome":"Grande","largura":200,"altura":100}]},{"nome":"Totem","icone":"totem","tamanhos":[{"nome":"Baixo","largura":60,"altura":180},{"nome":"Alto","largura":80,"altura":220}]},{"nome":"Sinalização interna","icone":"porta","tamanhos":[{"nome":"Placa de porta","largura":30,"altura":10},{"nome":"Placa quadrada","largura":20,"altura":20}]}],"quantidade":{"rotulo":"Quantidade de peças","opcoes":[1,2,5,10],"minimo":1,"maximo":500}}'::jsonb),
  ('vitrines', 'Adesivação de vitrines e vidros', 'sob-medida', null, 'guilherme', 10, 'vitrine', '{"partes":[{"nome":"Vitrine","icone":"vitrine","tamanhos":[{"nome":"Vitrine média","largura":200,"altura":200},{"nome":"Vitrine grande","largura":300,"altura":250}]},{"nome":"Porta de vidro","icone":"porta","tamanhos":[{"nome":"Porta padrão","largura":90,"altura":210},{"nome":"Porta dupla","largura":180,"altura":210}]},{"nome":"Janela","icone":"vidro","tamanhos":[{"nome":"Janela padrão","largura":100,"altura":100},{"nome":"Janela grande","largura":150,"altura":120}]},{"nome":"Divisória (jateado)","icone":"vidro","tamanhos":[{"nome":"Faixa jateada","largura":100,"altura":30},{"nome":"Divisória inteira","largura":100,"altura":200}]}]}'::jsonb),
  ('impressao-aplicacao', 'Impressão e aplicação', 'sob-medida', null, 'guilherme', 11, 'aplicacao', '{"partes":[{"nome":"Parede","icone":"parede","tamanhos":[{"nome":"Parede pequena","largura":200,"altura":250},{"nome":"Parede grande","largura":300,"altura":250}]},{"nome":"Vidro","icone":"vidro","tamanhos":[{"nome":"Vidro padrão","largura":100,"altura":100}]},{"nome":"Piso","icone":"piso","tamanhos":[{"nome":"Adesivo de piso","largura":50,"altura":50},{"nome":"Adesivo de piso grande","largura":100,"altura":100}]},{"nome":"Porta","icone":"porta","tamanhos":[{"nome":"Porta padrão","largura":80,"altura":210}]},{"nome":"Outra superfície","icone":"outro","tamanhos":[]}]}'::jsonb),
  ('toldos', 'Toldos', 'sob-medida', null, 'guilherme', 12, 'toldo', '{"categorias":{"rotulo":"Tipo de toldo","opcoes":[{"nome":"Fixo","icone":"toldo"},{"nome":"Retrátil","icone":"toldo"},{"nome":"Cortina","icone":"vidro"}]},"partes":[{"nome":"Frente","icone":"toldo","tamanhos":[{"nome":"Pequeno","largura":150,"altura":80},{"nome":"Médio","largura":200,"altura":80},{"nome":"Grande","largura":300,"altura":100},{"nome":"Extra","largura":400,"altura":100}]},{"nome":"Laterais","icone":"toldo","tamanhos":[{"nome":"Lateral padrão","largura":80,"altura":80}]}]}'::jsonb),
  ('interiores', 'Comunicação visual de interiores (paredes, quadros)', 'sob-medida', null, 'neia', 13, 'quadro', '{"partes":[{"nome":"Parede","icone":"parede","tamanhos":[{"nome":"Parede pequena","largura":200,"altura":250},{"nome":"Parede grande","largura":300,"altura":250}]},{"nome":"Quadro","icone":"quadro","tamanhos":[{"nome":"Pequeno","largura":30,"altura":40},{"nome":"Médio","largura":40,"altura":60},{"nome":"Grande","largura":60,"altura":90}]},{"nome":"Painel","icone":"roll-up","tamanhos":[{"nome":"Painel","largura":100,"altura":200}]},{"nome":"Porta","icone":"porta","tamanhos":[{"nome":"Porta padrão","largura":80,"altura":210}]}],"quantidade":{"rotulo":"Quantidade","opcoes":[1,2,3,5],"minimo":1,"maximo":100}}'::jsonb),
  ('displays', 'Bandeiras, wind banners e displays', 'sob-medida', null, 'neia', 14, 'bandeira', '{"partes":[{"nome":"Banner","icone":"roll-up","tamanhos":[{"nome":"Banner pequeno","largura":60,"altura":80},{"nome":"Banner médio","largura":80,"altura":120},{"nome":"Banner acadêmico","largura":90,"altura":120},{"nome":"Banner grande","largura":100,"altura":200}]},{"nome":"Roll-up","icone":"roll-up","tamanhos":[{"nome":"Roll-up padrão","largura":80,"altura":200},{"nome":"Roll-up largo","largura":100,"altura":200}]},{"nome":"Wind banner","icone":"wind-banner","tamanhos":[{"nome":"Wind banner 2 m","largura":70,"altura":200},{"nome":"Wind banner 2,8 m","largura":70,"altura":280}]},{"nome":"Bandeira","icone":"bandeira","tamanhos":[{"nome":"Bandeira pequena","largura":90,"altura":130},{"nome":"Bandeira grande","largura":130,"altura":200}]},{"nome":"Display de chão","icone":"totem","tamanhos":[{"nome":"Display","largura":60,"altura":160}]}],"quantidade":{"rotulo":"Quantidade","opcoes":[1,2,5,10,20],"minimo":1,"maximo":500}}'::jsonb),
  ('impressos', 'Cartões, panfletos e impressos', 'sob-medida', null, 'neia', 15, 'impressos', '{"partes":[{"nome":"Cartão de visita","icone":"impressos","tamanhos":[{"nome":"Padrão","largura":9,"altura":5}]},{"nome":"Panfleto","icone":"impressos","tamanhos":[{"nome":"A6","largura":10.5,"altura":14.8},{"nome":"A5","largura":14.8,"altura":21},{"nome":"A4","largura":21,"altura":29.7}]},{"nome":"Folder","icone":"impressos","tamanhos":[{"nome":"A4 com dobra","largura":21,"altura":29.7}]},{"nome":"Etiqueta / adesivo","icone":"impressos","tamanhos":[{"nome":"Redonda 3 cm","largura":3,"altura":3},{"nome":"Quadrada 5 cm","largura":5,"altura":5},{"nome":"Retangular","largura":10,"altura":5}]}],"quantidade":{"rotulo":"Quantidade","opcoes":[100,250,500,1000,2500,5000],"minimo":50,"maximo":100000}}'::jsonb),
  ('criacao-arte', 'Criação de arte e identidade visual', 'sob-medida', null, 'neia', 16, 'criacao', '{"partes":[{"nome":"Logotipo","icone":"criacao","tamanhos":[]},{"nome":"Identidade visual completa","icone":"projeto","tamanhos":[]},{"nome":"Arte para redes sociais","icone":"quadro","tamanhos":[]},{"nome":"Arte para impresso","icone":"impressos","tamanhos":[]},{"nome":"Arte para veículo ou fachada","icone":"plotagem","tamanhos":[]}]}'::jsonb),
  ('projeto-personalizado', 'Projeto personalizado', 'sob-medida', null, null, 17, 'projeto', '{"medidaLivre":true}'::jsonb);
