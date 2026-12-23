-- Pedidos e orçamentos vindos do site.
-- O visitante não lê nem grava as tabelas direto: só pelas funções abaixo,
-- que validam os dados e calculam o preço a partir do catálogo (o preço do navegador é ignorado).

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity unique,
  cliente_nome text not null check (char_length(cliente_nome) between 2 and 80),
  cliente_telefone text not null check (cliente_telefone ~ '^[0-9()+ -]{10,20}$'),
  entrega text not null check (entrega in ('retirada', 'entrega')),
  endereco text check (char_length(endereco) <= 160),
  observacoes text check (char_length(observacoes) <= 500),
  subtotal numeric(10, 2) not null,
  status text not null default 'novo' check (status in ('novo', 'em_atendimento', 'em_producao', 'pronto', 'entregue', 'cancelado')),
  criado_em timestamptz not null default now(),
  check (entrega = 'retirada' or char_length(coalesce(endereco, '')) >= 5)
);

create table public.pedido_itens (
  id bigint generated always as identity primary key,
  pedido_id uuid not null references public.pedidos (id) on delete cascade,
  produto_id text not null references public.produtos (id),
  produto_nome text not null,
  tamanho text not null,
  acabamento text not null,
  arte text not null,
  arquivo text,
  quantidade int not null check (quantidade between 1 and 100),
  preco_unitario numeric(10, 2) not null
);
create index pedido_itens_pedido_idx on public.pedido_itens (pedido_id);

create table public.orcamentos (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity unique,
  nome text not null check (char_length(nome) between 2 and 80),
  servico text not null check (char_length(servico) <= 80),
  medidas text check (char_length(medidas) <= 80),
  detalhes text not null check (char_length(detalhes) between 3 and 800),
  arquivo text,
  status text not null default 'novo' check (status in ('novo', 'respondido', 'aprovado', 'recusado')),
  criado_em timestamptz not null default now()
);

alter table public.pedidos enable row level security;
alter table public.pedido_itens enable row level security;
alter table public.orcamentos enable row level security;
-- Sem políticas para anon: acesso só pelas funções. A equipe (painel futuro) terá políticas próprias.

-- Caminho de arquivo aceito: entrada/<uuid>/<nome>, dentro do bucket "artes".
create function public.caminho_arquivo_valido(caminho text) returns boolean
language sql immutable as $$
  select caminho is null or caminho ~ '^entrada/[0-9a-f-]{36}/[^/]{1,120}$'
$$;

create function public.criar_pedido(cliente jsonb, itens jsonb)
returns table (pedido_id uuid, numero bigint, subtotal numeric)
language plpgsql security definer set search_path = public as $$
declare
  novo_id uuid;
  item jsonb;
  prod record;
  fator_tamanho numeric;
  fator_acabamento numeric;
  preco numeric(10, 2);
  qtd int;
  total numeric(10, 2) := 0;
begin
  if jsonb_typeof(itens) <> 'array' or jsonb_array_length(itens) = 0 or jsonb_array_length(itens) > 30 then
    raise exception 'Itens do pedido inválidos';
  end if;
  -- Validação antes do insert, para devolver mensagens claras (sem expor a linha no erro).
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

    qtd := (item->>'quantidade')::int;
    if qtd is null or qtd < 1 or qtd > 100 then raise exception 'Quantidade inválida'; end if;
    if not caminho_arquivo_valido(item->>'arquivo') then raise exception 'Arquivo inválido'; end if;

    preco := round(prod.preco_base * fator_tamanho * fator_acabamento, 2);
    total := total + preco * qtd;

    insert into pedido_itens (pedido_id, produto_id, produto_nome, tamanho, acabamento, arte, arquivo, quantidade, preco_unitario)
    values (novo_id, prod.id, prod.nome, item->>'tamanho', item->>'acabamento', left(coalesce(item->>'arte', ''), 60),
            nullif(item->>'arquivo', ''), qtd, preco);
  end loop;

  update pedidos set subtotal = total where id = novo_id;
  return query select p.id, p.numero, p.subtotal from pedidos p where p.id = novo_id;
end;
$$;

create function public.criar_orcamento(dados jsonb)
returns table (orcamento_id uuid, numero bigint)
language plpgsql security definer set search_path = public as $$
begin
  if not caminho_arquivo_valido(dados->>'arquivo') then raise exception 'Arquivo inválido'; end if;
  if char_length(trim(coalesce(dados->>'nome', ''))) not between 2 and 80 then raise exception 'Nome inválido'; end if;
  if char_length(trim(coalesce(dados->>'detalhes', ''))) not between 3 and 800 then raise exception 'Descreva o que você precisa'; end if;
  return query
    insert into orcamentos (nome, servico, medidas, detalhes, arquivo)
    values (trim(dados->>'nome'), trim(dados->>'servico'), nullif(trim(coalesce(dados->>'medidas', '')), ''),
            trim(dados->>'detalhes'), nullif(dados->>'arquivo', ''))
    returning id, orcamentos.numero;
end;
$$;

revoke all on function public.criar_pedido(jsonb, jsonb) from public;
revoke all on function public.criar_orcamento(jsonb) from public;
grant execute on function public.criar_pedido(jsonb, jsonb) to anon, authenticated;
grant execute on function public.criar_orcamento(jsonb) to anon, authenticated;
