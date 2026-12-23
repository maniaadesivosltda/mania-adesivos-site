-- Editor "Crie sua arte": artes salvas na conta do cliente e taxa por origem da arte.
-- Arte feita no editor paga só o material e a taxa da plataforma (opcoes_arte.taxa, cobrada uma vez por item).

-- ---------- Origem da arte (vem do seed, gerado de src/dados/catalogo.js) ----------
create table public.opcoes_arte (
  nome text primary key,
  taxa numeric(10, 2) not null default 0 check (taxa >= 0),
  so_editor boolean not null default false,
  ordem int not null default 0
);
alter table public.opcoes_arte enable row level security;
create policy "opções de arte visíveis" on public.opcoes_arte for select to anon, authenticated using (true);

alter table public.pedido_itens add column taxa_arte numeric(10, 2) not null default 0;

-- Mesma função de antes, agora validando a origem da arte e somando a taxa ao subtotal.
create or replace function public.criar_pedido(cliente jsonb, itens jsonb)
returns table (pedido_id uuid, numero bigint, subtotal numeric)
language plpgsql security definer set search_path = public as $$
declare
  novo_id uuid;
  item jsonb;
  prod record;
  fator_tamanho numeric;
  fator_acabamento numeric;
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
    if fator_tamanho is null or fator_acabamento is null then raise exception 'Opção de produto inválida'; end if;

    select o.taxa into taxa from opcoes_arte o where o.nome = item->>'arte';
    if taxa is null then raise exception 'Opção de arte inválida'; end if;

    qtd := (item->>'quantidade')::int;
    if qtd is null or qtd < 1 or qtd > 100 then raise exception 'Quantidade inválida'; end if;
    if not caminho_arquivo_valido(item->>'arquivo') then raise exception 'Arquivo inválido'; end if;

    preco := round(prod.preco_base * fator_tamanho * fator_acabamento, 2);
    total := total + preco * qtd + taxa;

    insert into pedido_itens (pedido_id, produto_id, produto_nome, tamanho, acabamento, arte, arquivo, quantidade, preco_unitario, taxa_arte)
    values (novo_id, prod.id, prod.nome, item->>'tamanho', item->>'acabamento', item->>'arte',
            nullif(item->>'arquivo', ''), qtd, preco, taxa);
  end loop;

  update pedidos set subtotal = total where id = novo_id;
  return query select p.id, p.numero, p.subtotal from pedidos p where p.id = novo_id;
end;
$$;

-- ---------- Artes salvas pelo cliente ----------
-- conteudo = projeto do editor (JSON do Fabric.js); previa = miniatura PNG (data URL) para a lista.
create table public.artes (
  id bigint generated always as identity primary key,
  cliente_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 60),
  produto_id text references public.produtos (id) on delete set null,
  tamanho text not null check (char_length(tamanho) <= 40),
  largura_mm numeric(7, 1) not null check (largura_mm between 10 and 5000),
  altura_mm numeric(7, 1) not null check (altura_mm between 10 and 5000),
  conteudo jsonb not null check (octet_length(conteudo::text) <= 8388608),
  previa text check (previa is null or (previa like 'data:image/%' and octet_length(previa) <= 300000)),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index artes_cliente_idx on public.artes (cliente_id, atualizado_em desc);

create function public.artes_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  new.cliente_id := old.cliente_id; -- a arte não muda de dono
  return new;
end $$;
create trigger artes_atualizado_em before update on public.artes
  for each row execute function public.artes_atualizado_em();

alter table public.artes enable row level security;
create policy "artes: as próprias" on public.artes for all to authenticated
  using (cliente_id = (select auth.uid())) with check (cliente_id = (select auth.uid()));
