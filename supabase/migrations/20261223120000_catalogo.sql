-- Catálogo: categorias, produtos e opções, serviços, portfólio e banners.
-- Leitura pública só do que está ativo. Escrita apenas pelo painel (futuro) ou seed.

create table public.categorias (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  nome text not null,
  nome_longo text not null,
  imagem text not null,
  ordem int not null default 0,
  ativo boolean not null default true
);

create table public.produtos (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  categoria_id text not null references public.categorias (id),
  nome text not null,
  descricao text not null,
  detalhes text[] not null default '{}',
  preco_base numeric(10, 2) not null check (preco_base > 0),
  unidade text not null,
  imagem text not null,
  prazo text,
  ordem int not null default 0,
  ativo boolean not null default true
);
create index produtos_categoria_idx on public.produtos (categoria_id);

create table public.produto_opcoes (
  id bigint generated always as identity primary key,
  produto_id text not null references public.produtos (id) on delete cascade,
  tipo text not null check (tipo in ('tamanho', 'acabamento')),
  nome text not null,
  fator numeric(6, 3) not null check (fator > 0),
  ordem int not null default 0,
  unique (produto_id, tipo, nome)
);

create table public.servicos (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  titulo text not null,
  descricao text not null,
  imagem text not null,
  ordem int not null default 0,
  ativo boolean not null default true
);

create table public.portfolio (
  id bigint generated always as identity primary key,
  titulo text not null,
  servico text not null,
  imagem text not null,
  ordem int not null default 0,
  ativo boolean not null default true
);

create table public.destaques (
  id bigint generated always as identity primary key,
  chamada text not null,
  titulo text not null,
  titulo_destaque text not null,
  texto text not null,
  imagem text not null,
  botao text not null,
  destino text not null,
  ordem int not null default 0,
  ativo boolean not null default true
);

alter table public.categorias enable row level security;
alter table public.produtos enable row level security;
alter table public.produto_opcoes enable row level security;
alter table public.servicos enable row level security;
alter table public.portfolio enable row level security;
alter table public.destaques enable row level security;

create policy "catálogo visível" on public.categorias for select to anon, authenticated using (ativo);
create policy "catálogo visível" on public.produtos for select to anon, authenticated using (ativo);
create policy "catálogo visível" on public.produto_opcoes for select to anon, authenticated
  using (exists (select 1 from public.produtos p where p.id = produto_id and p.ativo));
create policy "catálogo visível" on public.servicos for select to anon, authenticated using (ativo);
create policy "catálogo visível" on public.portfolio for select to anon, authenticated using (ativo);
create policy "catálogo visível" on public.destaques for select to anon, authenticated using (ativo);
