-- Notificações no site (sininho), preferências de e-mail e foto de perfil.
-- As notificações nascem por gatilho no banco: mudança de status do pedido/orçamento e mensagem da equipe.
-- O cliente só lê e marca como lidas as próprias; ninguém as cria pelo site.

-- ---------- Preferências no perfil ----------
alter table public.perfis
  add column foto text,                                         -- caminho no bucket "avatares"
  add column email_pedidos boolean not null default true,       -- andamento de pedidos e orçamentos
  add column email_mensagens boolean not null default true;     -- mensagens da equipe no chat
-- Promoções e novidades já existem: perfis.aceita_novidades.

alter table public.perfis add constraint perfis_foto_do_dono
  check (foto is null or foto like id::text || '/%');

-- ---------- Notificações ----------
create table public.notificacoes (
  id bigint generated always as identity primary key,
  perfil_id uuid not null references public.perfis (id) on delete cascade,
  tipo text not null check (tipo in ('status', 'mensagem', 'promocao', 'aviso')),
  titulo text not null check (char_length(titulo) between 1 and 120),
  texto text not null default '' check (char_length(texto) <= 300),
  link text not null default '' check (char_length(link) <= 200),
  chave text,                                                    -- agrupa (ex.: mensagens do mesmo pedido)
  criado_em timestamptz not null default now(),
  lida_em timestamptz
);
create index notificacoes_perfil_idx on public.notificacoes (perfil_id, criado_em desc);
create unique index notificacoes_chave_aberta on public.notificacoes (perfil_id, chave) where lida_em is null and chave is not null;

alter table public.notificacoes enable row level security;
create policy "notificação: ver as próprias" on public.notificacoes for select to authenticated
  using (perfil_id = (select auth.uid()));
-- Marcar como lida: só o campo lida_em (as demais colunas ficam protegidas pelo gatilho abaixo).
create policy "notificação: marcar as próprias" on public.notificacoes for update to authenticated
  using (perfil_id = (select auth.uid())) with check (perfil_id = (select auth.uid()));
create policy "notificação: apagar as próprias" on public.notificacoes for delete to authenticated
  using (perfil_id = (select auth.uid()));

create function public.proteger_notificacao() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- Pelo site (papel authenticated) só muda lida_em; as funções do banco (dono postgres) podem agrupar.
  if current_user = 'authenticated' and (new.perfil_id, new.tipo, new.titulo, new.texto, new.link, new.chave, new.criado_em)
     is distinct from (old.perfil_id, old.tipo, old.titulo, old.texto, old.link, old.chave, old.criado_em) then
    raise exception 'Alteração não permitida';
  end if;
  return new;
end $$;
create trigger proteger_notificacao before update on public.notificacoes
  for each row execute function public.proteger_notificacao();

/** Cria a notificação; com chave, atualiza a que ainda não foi lida em vez de repetir. */
create function public.notificar(perfil uuid, tipo text, titulo text, texto text, link text, chave text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if perfil is null then return; end if;
  if chave is not null then
    update public.notificacoes n set titulo = notificar.titulo, texto = left(notificar.texto, 300), criado_em = now()
      where n.perfil_id = perfil and n.chave = notificar.chave and n.lida_em is null;
    if found then return; end if;
  end if;
  insert into public.notificacoes (perfil_id, tipo, titulo, texto, link, chave)
  values (perfil, tipo, titulo, left(texto, 300), link, chave);
end $$;
revoke execute on function public.notificar(uuid, text, text, text, text, text) from public, anon, authenticated;

-- Status do pedido mudou → avisa o dono.
create function public.notificar_status_pedido() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  rotulo text := case new.status
    when 'em_atendimento' then 'está em atendimento'
    when 'em_producao' then 'entrou em produção'
    when 'pronto' then case when new.entrega = 'entrega' then 'está pronto e sai para entrega' else 'está pronto para retirar na loja' end
    when 'entregue' then 'foi entregue. Obrigado pela preferência!'
    when 'cancelado' then 'foi cancelado'
    else null end;
begin
  if rotulo is not null and new.status is distinct from old.status then
    perform public.notificar(new.cliente_id, 'status', 'Pedido nº ' || new.numero || ' ' || rotulo,
      '', 'pedidos', null);
  end if;
  return null;
end $$;
create trigger notificar_status_pedido after update of status on public.pedidos
  for each row execute function public.notificar_status_pedido();

create function public.notificar_status_orcamento() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  rotulo text := case new.status
    when 'respondido' then 'foi respondido: veja o valor e os detalhes'
    when 'aprovado' then 'foi aprovado. Vamos começar!'
    when 'recusado' then 'foi encerrado'
    else 'mudou de situação' end;
begin
  if new.status is distinct from old.status and new.status <> 'novo' then
    perform public.notificar(new.cliente_id, 'status', 'Orçamento nº ' || new.numero || ' ' || rotulo,
      new.servico, 'orcamentos', null);
  end if;
  return null;
end $$;
create trigger notificar_status_orcamento after update of status on public.orcamentos
  for each row execute function public.notificar_status_orcamento();

-- Mensagem da equipe no chat → avisa o cliente (uma notificação por conversa até ele ler).
create function public.notificar_mensagem() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid;
  numero bigint;
  tipo text := case when new.pedido_id is not null then 'Pedido' else 'Orçamento' end;
begin
  if not new.da_equipe then return null; end if;
  if new.pedido_id is not null then
    select p.cliente_id, p.numero into dono, numero from public.pedidos p where p.id = new.pedido_id;
  else
    select o.cliente_id, o.numero into dono, numero from public.orcamentos o where o.id = new.orcamento_id;
  end if;
  perform public.notificar(dono, 'mensagem', new.autor_nome || ' respondeu sobre o ' || lower(tipo) || ' nº ' || numero,
    new.texto, case when new.pedido_id is not null then 'pedidos' else 'orcamentos' end,
    'mensagem:' || coalesce(new.pedido_id::text, new.orcamento_id::text));
  return null;
end $$;
create trigger notificar_mensagem after insert on public.mensagens
  for each row execute function public.notificar_mensagem();

-- Ler as mensagens também dá a notificação daquela conversa por lida.
create or replace function public.marcar_mensagens_lidas(pedido uuid, orcamento uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  equipe boolean := public.eh_equipe();
begin
  if not (equipe or public.dono_da_conversa(pedido, orcamento)) then
    raise exception 'Sem permissão';
  end if;
  update public.mensagens m set lida_em = now()
    where m.lida_em is null and m.da_equipe <> equipe
      and ((pedido is not null and m.pedido_id = pedido) or (orcamento is not null and m.orcamento_id = orcamento));
  if not equipe then
    update public.notificacoes n set lida_em = now()
      where n.perfil_id = (select auth.uid()) and n.lida_em is null
        and n.chave = 'mensagem:' || coalesce(pedido::text, orcamento::text);
  end if;
end $$;

alter publication supabase_realtime add table public.notificacoes;

-- ---------- Foto de perfil ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatares', 'avatares', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Cada pessoa só grava na própria pasta: avatares/<id da conta>/arquivo
create policy "avatar: enviar o próprio" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatar: trocar o próprio" on storage.objects for update to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatar: apagar o próprio" on storage.objects for delete to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);
