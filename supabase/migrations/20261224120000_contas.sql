-- Contas de clientes (Supabase Auth): perfil, CPF, endereços e favoritos.
-- Pedidos e orçamentos feitos por quem está logado ficam ligados à conta.
-- Login com CPF: a Edge Function login-cpf (supabase/functions) usa a tabela tentativas_login_cpf.

-- Dígitos verificadores do CPF (só números, 11 dígitos). Mesma regra de src/servicos/validacao.js.
create function public.cpf_valido(cpf text) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  d int[];
  s int;
  r int;
begin
  if cpf is null or cpf !~ '^[0-9]{11}$' or cpf ~ '^(\d)\1{10}$' then
    return false;
  end if;
  d := array(select substr(cpf, g, 1)::int from generate_series(1, 11) g);
  s := 0;
  for i in 1..9 loop s := s + d[i] * (11 - i); end loop;
  r := (s * 10) % 11;
  if r = 10 then r := 0; end if;
  if r <> d[10] then return false; end if;
  s := 0;
  for i in 1..10 loop s := s + d[i] * (12 - i); end loop;
  r := (s * 10) % 11;
  if r = 10 then r := 0; end if;
  return r = d[11];
end $$;

create type public.papel_usuario as enum ('cliente', 'atendimento', 'producao', 'admin');

create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  nome text not null default '' check (char_length(nome) <= 80),
  telefone text not null default '' check (telefone ~ '^[0-9]{0,15}$'),
  cpf text unique check (cpf is null or public.cpf_valido(cpf)),
  papel public.papel_usuario not null default 'cliente',
  ativo boolean not null default true,
  termos_aceitos_em timestamptz,
  aceita_novidades boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on column public.perfis.cpf is 'Só números. Usado no login com CPF e na nota fiscal.';
comment on column public.perfis.termos_aceitos_em is 'Aceite dos termos e da política de privacidade (null = cadastro incompleto).';

-- Cria o perfil quando a conta nasce (e-mail ou Google). Os dados do cadastro vêm em raw_user_meta_data.
create function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  novo_cpf text := nullif(regexp_replace(coalesce(meta ->> 'cpf', ''), '\D', '', 'g'), '');
  termos timestamptz;
begin
  if novo_cpf is not null and (not public.cpf_valido(novo_cpf)
      or exists (select 1 from public.perfis p where p.cpf = novo_cpf)) then
    novo_cpf := null; -- inválido ou já usado: o cliente informa de novo ao completar o cadastro
  end if;
  begin
    termos := (meta ->> 'termos_aceitos_em')::timestamptz;
  exception when others then
    termos := null;
  end;
  insert into public.perfis (id, email, nome, telefone, cpf, termos_aceitos_em, aceita_novidades)
  values (
    new.id,
    lower(new.email),
    left(coalesce(meta ->> 'nome', meta ->> 'full_name', meta ->> 'name', ''), 80),
    left(regexp_replace(coalesce(meta ->> 'telefone', ''), '\D', '', 'g'), 15),
    novo_cpf,
    termos,
    coalesce((meta ->> 'aceita_novidades')::boolean, false)
  );
  return new;
end $$;

create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.criar_perfil();

-- O cliente edita o próprio perfil, mas não muda papel, situação, e-mail ou um CPF já informado.
create function public.proteger_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.atualizado_em := now();
  if (select auth.uid()) is null then
    return new; -- manutenção pelo SQL/Studio
  end if;
  if new.papel is distinct from old.papel or new.ativo is distinct from old.ativo
     or new.email is distinct from old.email or new.criado_em is distinct from old.criado_em then
    raise exception 'Alteração não permitida';
  end if;
  if old.cpf is not null and new.cpf is distinct from old.cpf then
    raise exception 'Para alterar o CPF, fale com a Mania';
  end if;
  return new;
end $$;

create trigger proteger_perfil before update on public.perfis
  for each row execute function public.proteger_perfil();

alter table public.perfis enable row level security;
create policy "perfil: ver o próprio" on public.perfis for select to authenticated
  using (id = (select auth.uid()));
create policy "perfil: editar o próprio" on public.perfis for update to authenticated
  using (id = (select auth.uid()) and ativo) with check (id = (select auth.uid()));

-- Avisa "CPF já cadastrado" no formulário antes de criar a conta.
create function public.cpf_em_uso(cpf text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis p where p.cpf = regexp_replace(cpf_em_uso.cpf, '\D', '', 'g'))
$$;
grant execute on function public.cpf_em_uso(text) to anon, authenticated;

-- Tentativas de login por CPF (só a Edge Function, com a chave de serviço, usa esta tabela).
create table public.tentativas_login_cpf (
  cpf text primary key,
  falhas int not null default 0,
  bloqueado_ate timestamptz,
  atualizado_em timestamptz not null default now()
);
alter table public.tentativas_login_cpf enable row level security;
revoke all on public.tentativas_login_cpf from anon, authenticated;

-- ---------- Endereços ----------
create table public.enderecos (
  id bigint generated always as identity primary key,
  cliente_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  apelido text not null default 'Casa' check (char_length(apelido) between 1 and 30),
  cep text not null check (cep ~ '^[0-9]{8}$'),
  logradouro text not null check (char_length(logradouro) between 2 and 120),
  numero text not null check (char_length(numero) between 1 and 10),
  complemento text not null default '' check (char_length(complemento) <= 60),
  bairro text not null default '' check (char_length(bairro) <= 60),
  cidade text not null check (char_length(cidade) between 2 and 60),
  uf text not null check (uf ~ '^[A-Z]{2}$'),
  principal boolean not null default false,
  criado_em timestamptz not null default now()
);
create index enderecos_cliente_idx on public.enderecos (cliente_id);
create unique index enderecos_um_principal on public.enderecos (cliente_id) where principal;

alter table public.enderecos enable row level security;
create policy "endereços: os próprios" on public.enderecos for all to authenticated
  using (cliente_id = (select auth.uid())) with check (cliente_id = (select auth.uid()));

-- ---------- Favoritos ----------
create table public.favoritos (
  cliente_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  produto_id text not null references public.produtos (id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (cliente_id, produto_id)
);
alter table public.favoritos enable row level security;
create policy "favoritos: os próprios" on public.favoritos for all to authenticated
  using (cliente_id = (select auth.uid())) with check (cliente_id = (select auth.uid()));

-- ---------- Pedidos e orçamentos ligados à conta ----------
alter table public.pedidos add column cliente_id uuid references public.perfis (id) on delete set null;
alter table public.orcamentos add column cliente_id uuid references public.perfis (id) on delete set null;
create index pedidos_cliente_idx on public.pedidos (cliente_id);
create index orcamentos_cliente_idx on public.orcamentos (cliente_id);

-- Quem cria é sempre o usuário da requisição (nulo para visitante); o navegador não escolhe.
create function public.definir_cliente() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.cliente_id := (select auth.uid());
  return new;
end $$;
create trigger definir_cliente before insert on public.pedidos
  for each row execute function public.definir_cliente();
create trigger definir_cliente before insert on public.orcamentos
  for each row execute function public.definir_cliente();

create policy "pedidos: ver os próprios" on public.pedidos for select to authenticated
  using (cliente_id = (select auth.uid()));
create policy "itens: ver os dos próprios pedidos" on public.pedido_itens for select to authenticated
  using (exists (select 1 from public.pedidos p where p.id = pedido_id and p.cliente_id = (select auth.uid())));
create policy "orçamentos: ver os próprios" on public.orcamentos for select to authenticated
  using (cliente_id = (select auth.uid()));
