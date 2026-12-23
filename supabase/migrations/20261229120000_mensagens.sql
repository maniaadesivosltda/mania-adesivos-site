-- Chat do pedido/orçamento entre o cliente (dono, com conta) e a equipe.
-- Quem escreve e se é da equipe vem do banco (gatilho), nunca do navegador.
-- Pedidos de visitante (sem conta) não têm chat: o atendimento segue pelo WhatsApp.

create table public.mensagens (
  id bigint generated always as identity primary key,
  pedido_id uuid references public.pedidos (id) on delete cascade,
  orcamento_id uuid references public.orcamentos (id) on delete cascade,
  autor_id uuid references public.perfis (id) on delete set null,
  autor_nome text not null default '',
  da_equipe boolean not null default false,
  texto text not null check (char_length(texto) between 1 and 1000),
  criado_em timestamptz not null default now(),
  lida_em timestamptz,
  check (num_nonnulls(pedido_id, orcamento_id) = 1)
);

create index mensagens_pedido_idx on public.mensagens (pedido_id, criado_em);
create index mensagens_orcamento_idx on public.mensagens (orcamento_id, criado_em);
create index mensagens_nao_lidas_idx on public.mensagens (da_equipe) where lida_em is null;

-- O cliente é dono do pedido/orçamento desta mensagem?
create function public.dono_da_conversa(pedido uuid, orcamento uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pedidos p where p.id = pedido and p.cliente_id = (select auth.uid()))
      or exists (select 1 from public.orcamentos o where o.id = orcamento and o.cliente_id = (select auth.uid()))
$$;
revoke execute on function public.dono_da_conversa(uuid, uuid) from public, anon;
grant execute on function public.dono_da_conversa(uuid, uuid) to authenticated;

create function public.preparar_mensagem() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  nome text;
begin
  new.texto := trim(new.texto);
  new.autor_id := (select auth.uid());
  new.da_equipe := public.eh_equipe();
  new.criado_em := now();
  new.lida_em := null;
  select split_part(trim(coalesce(f.nome, p.nome, '')), ' ', 1) into nome
    from public.perfis p left join public.funcionarios f on f.perfil_id = p.id
    where p.id = new.autor_id;
  new.autor_nome := coalesce(nullif(nome, ''), case when new.da_equipe then 'Equipe Mania' else 'Cliente' end);
  return new;
end;
$$;

create trigger mensagens_preparar before insert on public.mensagens
  for each row execute function public.preparar_mensagem();

alter table public.mensagens enable row level security;

create policy "mensagens: ver" on public.mensagens for select to authenticated
  using ((select public.eh_equipe()) or public.dono_da_conversa(pedido_id, orcamento_id));

create policy "mensagens: escrever" on public.mensagens for insert to authenticated
  with check ((select public.eh_equipe()) or public.dono_da_conversa(pedido_id, orcamento_id));
-- Sem update/delete: mensagens não são editadas. Marcar como lida só pela função abaixo.

-- Marca como lidas as mensagens do outro lado nesta conversa.
create function public.marcar_mensagens_lidas(pedido uuid, orcamento uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  equipe boolean := public.eh_equipe();
begin
  if not equipe and not public.dono_da_conversa(pedido, orcamento) then
    raise exception 'Sem permissão' using errcode = '42501';
  end if;
  update public.mensagens m set lida_em = now()
  where m.lida_em is null and m.da_equipe <> equipe
    and ((pedido is not null and m.pedido_id = pedido) or (orcamento is not null and m.orcamento_id = orcamento));
end;
$$;
revoke execute on function public.marcar_mensagens_lidas(uuid, uuid) from public, anon;
grant execute on function public.marcar_mensagens_lidas(uuid, uuid) to authenticated;

-- Mensagens novas chegam na hora (Realtime respeita as políticas acima).
alter publication supabase_realtime add table public.mensagens;
