-- Editor "Crie sua arte" e preços editáveis no painel.
-- 1) produtos: no_editor (aparece no editor) e tamanho_livre ({minimo, maximo} em cm, ou null).
-- 2) Tamanho personalizado ("Personalizado: 25 × 40 cm") entra no pedido com preço a combinar (null).
-- 3) configuracoes.exibir_precos: o admin escolhe se o site mostra os valores.
-- 4) salvar_produto_editor: o admin troca tamanhos, materiais e limites de um produto.

alter table public.produtos
  add column no_editor boolean not null default true,
  add column tamanho_livre jsonb check (
    tamanho_livre is null or (
      jsonb_typeof(tamanho_livre) = 'object'
      and jsonb_typeof(tamanho_livre->'minimo') = 'number' and jsonb_typeof(tamanho_livre->'maximo') = 'number'
      and (tamanho_livre->>'minimo')::numeric >= 1
      and (tamanho_livre->>'maximo')::numeric <= 500
      and (tamanho_livre->>'minimo')::numeric <= (tamanho_livre->>'maximo')::numeric
    )
  );

alter table public.pedido_itens alter column preco_unitario drop not null;

insert into public.configuracoes (chave, valor) values ('exibir_precos', 'true'::jsonb)
on conflict (chave) do nothing;

-- "Personalizado: 25 × 40 cm" → largura e altura (cm), ou null.
create function public.tamanho_livre_medidas(nome text)
returns numeric[] language sql immutable set search_path = '' as $$
  select case when m is null then null else array[replace(m[1], ',', '.')::numeric, replace(m[2], ',', '.')::numeric] end
  from (select regexp_match(nome, '^Personalizado: (\d+(?:,\d)?) × (\d+(?:,\d)?) cm$') as m) r
$$;

create or replace function public.criar_pedido(cliente jsonb, itens jsonb)
returns table (pedido_id uuid, numero bigint, subtotal numeric)
language plpgsql security definer set search_path = public as $$
declare
  novo_id uuid;
  item jsonb;
  prod record;
  fator_tamanho numeric;
  fator_acabamento numeric;
  medidas numeric[];
  taxa numeric(10, 2);
  preco numeric(10, 2);
  qtd int;
  total numeric(10, 2) := 0;
begin
  if jsonb_typeof(itens) <> 'array' or jsonb_array_length(itens) = 0 or jsonb_array_length(itens) > 30 then
    raise exception 'Itens do pedido inválidos';
  end if;
  if char_length(trim(coalesce(cliente->>'nome', ''))) not between 2 and 80 then raise exception 'Nome inválido'; end if;
  if coalesce(cliente->>'telefone', '') !~ '^[0-9()+ -]{10,20}$' then raise exception 'Telefone inválido'; end if;
  if coalesce(cliente->>'entrega', '') not in ('retirada', 'entrega') then raise exception 'Forma de recebimento inválida'; end if;
  if cliente->>'entrega' = 'entrega' and char_length(trim(coalesce(cliente->>'endereco', ''))) < 5 then
    raise exception 'Informe o endereço de entrega';
  end if;

  insert into pedidos (cliente_nome, cliente_telefone, entrega, endereco, observacoes, subtotal)
  values (
    trim(cliente->>'nome'), trim(cliente->>'telefone'), cliente->>'entrega',
    nullif(trim(coalesce(cliente->>'endereco', '')), ''), nullif(trim(coalesce(cliente->>'observacoes', '')), ''), 0
  )
  returning id into novo_id;

  for item in select * from jsonb_array_elements(itens) loop
    select * into prod from produtos where id = item->>'produtoId' and ativo;
    if not found then raise exception 'Produto indisponível'; end if;

    select fator into fator_tamanho from produto_opcoes
      where produto_id = prod.id and tipo = 'tamanho' and nome = item->>'tamanho';
    select fator into fator_acabamento from produto_opcoes
      where produto_id = prod.id and tipo = 'acabamento' and nome = item->>'acabamento';
    medidas := null;
    if fator_tamanho is null then
      -- Tamanho personalizado: só nos produtos que permitem e dentro dos limites; preço a combinar.
      medidas := tamanho_livre_medidas(item->>'tamanho');
      if medidas is null or prod.tamanho_livre is null
        or least(medidas[1], medidas[2]) < (prod.tamanho_livre->>'minimo')::numeric
        or greatest(medidas[1], medidas[2]) > (prod.tamanho_livre->>'maximo')::numeric then
        raise exception 'Opção de produto inválida';
      end if;
    end if;
    if fator_acabamento is null then raise exception 'Opção de produto inválida'; end if;

    select o.taxa into taxa from opcoes_arte o where o.nome = item->>'arte';
    if taxa is null then raise exception 'Opção de arte inválida'; end if;

    qtd := (item->>'quantidade')::int;
    if qtd is null or qtd < 1 or qtd > 100 then raise exception 'Quantidade inválida'; end if;
    if not caminho_arquivo_valido(item->>'arquivo') then raise exception 'Arquivo inválido'; end if;

    preco := case when medidas is null then round(prod.preco_base * fator_tamanho * fator_acabamento, 2) end;
    if preco is not null then total := total + preco * qtd + taxa; end if;

    insert into pedido_itens (pedido_id, produto_id, produto_nome, tamanho, acabamento, arte, arquivo, quantidade, preco_unitario, taxa_arte)
    values (novo_id, prod.id, prod.nome, item->>'tamanho', item->>'acabamento', item->>'arte',
            nullif(item->>'arquivo', ''), qtd, preco, taxa);
  end loop;

  update pedidos set subtotal = total where id = novo_id;
  return query select p.id, p.numero, p.subtotal from pedidos p where p.id = novo_id;
end;
$$;

-- ---------- Painel: tamanhos, materiais e limites de um produto ----------
-- dados = { id, noEditor, tamanhoLivre: {minimo, maximo} | null,
--           tamanhos: [{nome, fator}], acabamentos: [{nome, fator}] }
create function public.salvar_produto_editor(dados jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  pid text := dados->>'id';
  tipo_opcao text;
  lista jsonb;
  opcao jsonb;
  posicao int;
  livre jsonb := nullif(dados->'tamanhoLivre', 'null'::jsonb);
begin
  if not public.eh_admin() then
    raise exception 'Sem permissão' using errcode = '42501';
  end if;
  if not exists (select 1 from produtos where id = pid) then raise exception 'Produto não encontrado'; end if;

  foreach tipo_opcao in array array['tamanho', 'acabamento'] loop
    lista := dados->(case tipo_opcao when 'tamanho' then 'tamanhos' else 'acabamentos' end);
    if jsonb_typeof(lista) <> 'array' or jsonb_array_length(lista) > 20
      or (tipo_opcao = 'acabamento' and jsonb_array_length(lista) = 0)
      or (tipo_opcao = 'tamanho' and jsonb_array_length(lista) = 0 and livre is null) then
      raise exception 'Opções inválidas';
    end if;
    for opcao in select * from jsonb_array_elements(lista) loop
      if char_length(trim(coalesce(opcao->>'nome', ''))) not between 1 and 40
        or trim(opcao->>'nome') like 'Personalizado:%'
        or jsonb_typeof(opcao->'fator') <> 'number'
        or (opcao->>'fator')::numeric not between 0.01 and 999 then
        raise exception 'Opções inválidas';
      end if;
    end loop;
    if (select count(distinct trim(o->>'nome')) from jsonb_array_elements(lista) o) <> jsonb_array_length(lista) then
      raise exception 'Nomes repetidos';
    end if;
  end loop;

  update produtos set no_editor = coalesce((dados->>'noEditor')::boolean, true), tamanho_livre = livre where id = pid;

  delete from produto_opcoes where produto_id = pid;
  foreach tipo_opcao in array array['tamanho', 'acabamento'] loop
    lista := dados->(case tipo_opcao when 'tamanho' then 'tamanhos' else 'acabamentos' end);
    posicao := 0;
    for opcao in select * from jsonb_array_elements(lista) loop
      posicao := posicao + 1;
      insert into produto_opcoes (produto_id, tipo, nome, fator, ordem)
      values (pid, tipo_opcao, trim(opcao->>'nome'), round((opcao->>'fator')::numeric, 3), posicao);
    end loop;
  end loop;
end;
$$;

revoke execute on function public.salvar_produto_editor(jsonb) from public, anon;
grant execute on function public.salvar_produto_editor(jsonb) to authenticated;
