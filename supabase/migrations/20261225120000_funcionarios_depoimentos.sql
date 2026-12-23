-- Equipe, encaminhamento por serviço e depoimentos.
-- funcionarios: quem trabalha na Mania (aparece no site). perfil_id liga a pessoa à conta dela no painel.
-- areas: serviços da gráfica e quem cuida de cada um. Pedidos e orçamentos novos já chegam com responsável.
-- depoimentos: qualquer pessoa envia; só aparece no site depois que o administrador aprova.

create table public.funcionarios (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  nome text not null check (char_length(nome) between 2 and 40),
  cargo text not null default '' check (char_length(cargo) <= 60),
  foto text check (char_length(foto) <= 120),
  apresentacao text not null default '' check (char_length(apresentacao) <= 300),
  perfil_id uuid unique references public.perfis (id) on delete set null,
  ativo boolean not null default true,
  ordem int not null default 0
);

create table public.areas (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  nome text not null unique check (char_length(nome) between 2 and 80),
  grupo text not null check (grupo in ('loja', 'sob-medida')),
  categoria_id text references public.categorias (id) on delete set null,
  responsavel text references public.funcionarios (id) on delete set null,
  ordem int not null default 0,
  check (grupo = 'sob-medida' or categoria_id is not null)
);

alter table public.pedidos add column responsavel text references public.funcionarios (id) on delete set null;
alter table public.orcamentos add column responsavel text references public.funcionarios (id) on delete set null;
create index pedidos_responsavel_idx on public.pedidos (responsavel);
create index orcamentos_responsavel_idx on public.orcamentos (responsavel);

-- Leitura pública da equipe sem expor a ligação com a conta (perfil_id).
alter table public.funcionarios enable row level security;
alter table public.areas enable row level security;
create policy "equipe visível" on public.funcionarios for select to anon, authenticated using (ativo);
create policy "áreas visíveis" on public.areas for select to anon, authenticated using (true);
revoke select on public.funcionarios from anon, authenticated;
grant select (id, nome, cargo, foto, apresentacao, ativo, ordem) on public.funcionarios to anon, authenticated;

create function public.eh_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis p where p.id = (select auth.uid()) and p.ativo and p.papel = 'admin')
$$;
revoke execute on function public.eh_admin() from public, anon;
grant execute on function public.eh_admin() to authenticated;

/** Funcionário ligado a quem está logado (null para clientes e para o administrador sem ficha). */
create function public.meu_funcionario() returns text
language sql stable security definer set search_path = '' as $$
  select f.id from public.funcionarios f where f.perfil_id = (select auth.uid()) and f.ativo
$$;
revoke execute on function public.meu_funcionario() from public, anon;
grant execute on function public.meu_funcionario() to authenticated;

-- ---------- Encaminhamento automático ----------
create function public.encaminhar_orcamento_novo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.responsavel is null then
    select a.responsavel into new.responsavel from public.areas a where a.grupo = 'sob-medida' and a.nome = new.servico;
  end if;
  return new;
end $$;
create trigger encaminhar_orcamento_novo before insert on public.orcamentos
  for each row execute function public.encaminhar_orcamento_novo();

-- O pedido fica com quem cuida da categoria do primeiro item que tiver responsável.
create function public.encaminhar_pedido_novo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.pedidos p set responsavel = (
    select a.responsavel from public.areas a join public.produtos pr on pr.categoria_id = a.categoria_id
    where pr.id = new.produto_id and a.grupo = 'loja'
  )
  where p.id = new.pedido_id and p.responsavel is null;
  return new;
end $$;
create trigger encaminhar_pedido_novo after insert on public.pedido_itens
  for each row execute function public.encaminhar_pedido_novo();

-- ---------- Encaminhar à mão ----------
-- Qualquer pessoa da equipe passa um pedido ou orçamento para outra (ou deixa sem responsável).
create function public.encaminhar(tipo text, registro uuid, funcionario text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_equipe() then raise exception 'Acesso restrito à equipe' using errcode = '42501'; end if;
  if funcionario is not null and not exists (select 1 from public.funcionarios f where f.id = funcionario and f.ativo) then
    raise exception 'Funcionário inválido' using errcode = '22023';
  end if;
  if tipo = 'pedido' then
    update public.pedidos set responsavel = funcionario where id = registro;
  elsif tipo = 'orcamento' then
    update public.orcamentos set responsavel = funcionario where id = registro;
  else
    raise exception 'Tipo inválido' using errcode = '22023';
  end if;
  if not found then raise exception 'Registro não encontrado'; end if;
end $$;
revoke execute on function public.encaminhar(text, uuid, text) from public, anon;
grant execute on function public.encaminhar(text, uuid, text) to authenticated;

-- Só o administrador muda quem cuida de cada serviço.
create function public.definir_responsavel_area(area text, funcionario text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_admin() then raise exception 'Só o administrador muda o encaminhamento' using errcode = '42501'; end if;
  if funcionario is not null and not exists (select 1 from public.funcionarios f where f.id = funcionario and f.ativo) then
    raise exception 'Funcionário inválido' using errcode = '22023';
  end if;
  update public.areas set responsavel = funcionario where id = area;
  if not found then raise exception 'Serviço não encontrado'; end if;
end $$;
revoke execute on function public.definir_responsavel_area(text, text) from public, anon;
grant execute on function public.definir_responsavel_area(text, text) to authenticated;

-- ---------- Depoimentos ----------
create table public.depoimentos (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 2 and 60),
  texto text not null check (char_length(texto) between 10 and 500),
  nota int not null check (nota between 1 and 5),
  funcionario text references public.funcionarios (id) on delete set null,
  cliente_id uuid references public.perfis (id) on delete set null,
  status text not null default 'pendente' check (status in ('pendente', 'aprovado', 'recusado')),
  criado_em timestamptz not null default now(),
  moderado_em timestamptz
);
create index depoimentos_status_idx on public.depoimentos (status, criado_em desc);

alter table public.depoimentos enable row level security;
create policy "depoimentos aprovados" on public.depoimentos for select to anon, authenticated using (status = 'aprovado');
create policy "equipe: ver depoimentos" on public.depoimentos for select to authenticated using ((select public.eh_equipe()));
revoke select on public.depoimentos from anon, authenticated;
grant select (id, nome, texto, nota, funcionario, status, criado_em) on public.depoimentos to anon, authenticated;

-- Envio público: sempre entra como pendente. O limite de pendentes evita encher a fila.
create function public.enviar_depoimento(dados jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_nota int;
begin
  if char_length(trim(coalesce(dados->>'nome', ''))) not between 2 and 60 then raise exception 'Informe seu nome' using errcode = '22023'; end if;
  if char_length(trim(coalesce(dados->>'texto', ''))) not between 10 and 500 then raise exception 'Escreva entre 10 e 500 caracteres' using errcode = '22023'; end if;
  v_nota := case when coalesce(dados->>'nota', '') ~ '^[1-5]$' then (dados->>'nota')::int end;
  if v_nota is null then raise exception 'Escolha uma nota de 1 a 5' using errcode = '22023'; end if;
  if nullif(dados->>'funcionario', '') is not null
     and not exists (select 1 from public.funcionarios f where f.id = dados->>'funcionario' and f.ativo) then
    raise exception 'Funcionário inválido' using errcode = '22023';
  end if;
  if (select count(*) from public.depoimentos where status = 'pendente') >= 300 then
    raise exception 'Recebemos muitos depoimentos agora. Tente de novo mais tarde.' using errcode = '54000';
  end if;
  insert into public.depoimentos (nome, texto, nota, funcionario, cliente_id)
  values (trim(dados->>'nome'), trim(dados->>'texto'), v_nota, nullif(dados->>'funcionario', ''), (select auth.uid()));
end $$;
revoke execute on function public.enviar_depoimento(jsonb) from public;
grant execute on function public.enviar_depoimento(jsonb) to anon, authenticated;

create function public.moderar_depoimento(depoimento uuid, novo_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_admin() then raise exception 'Só o administrador aprova depoimentos' using errcode = '42501'; end if;
  if novo_status not in ('pendente', 'aprovado', 'recusado') then raise exception 'Status inválido' using errcode = '22023'; end if;
  update public.depoimentos set status = novo_status, moderado_em = now() where id = depoimento;
  if not found then raise exception 'Depoimento não encontrado'; end if;
end $$;
revoke execute on function public.moderar_depoimento(uuid, text) from public, anon;
grant execute on function public.moderar_depoimento(uuid, text) to authenticated;
