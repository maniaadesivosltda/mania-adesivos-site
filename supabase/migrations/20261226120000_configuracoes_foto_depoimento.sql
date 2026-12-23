-- Configurações do site (liga/desliga pelo painel), foto opcional nos depoimentos e medidas maiores no orçamento.

-- ---------- Configurações ----------
-- Leitura pública (o site precisa saber o que está ligado); só o administrador muda, pela função.
create table public.configuracoes (
  chave text primary key,
  valor jsonb not null,
  atualizado_em timestamptz not null default now()
);
alter table public.configuracoes enable row level security;
create policy "configuracoes publicas" on public.configuracoes for select to anon, authenticated using (true);
grant select on public.configuracoes to anon, authenticated;

-- Convite "Avalie a Mania no Google" na tela de pedido concluído.
insert into public.configuracoes (chave, valor) values ('pedir_avaliacao_google', 'true');

create function public.definir_configuracao(p_chave text, p_valor jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_admin() then raise exception 'Só o administrador muda as configurações' using errcode = '42501'; end if;
  -- Só chaves que já existem e com o mesmo tipo de valor (nada de criar chave pelo navegador).
  update public.configuracoes set valor = p_valor, atualizado_em = now()
  where chave = p_chave and jsonb_typeof(valor) = jsonb_typeof(p_valor);
  if not found then raise exception 'Configuração inválida' using errcode = '22023'; end if;
end $$;
revoke execute on function public.definir_configuracao(text, jsonb) from public, anon;
grant execute on function public.definir_configuracao(text, jsonb) to authenticated;

-- ---------- Foto do depoimento ----------
-- Bucket privado: a foto só pode ser vista depois que o depoimento é aprovado (ou pela equipe).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('depoimentos', 'depoimentos', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

alter table public.depoimentos add column foto text
  check (foto ~ '^entrada/[0-9a-f-]{36}/foto\.(jpg|png|webp)$');
grant select (foto) on public.depoimentos to anon, authenticated;

create policy "visitante envia foto de depoimento" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'depoimentos' and name ~ '^entrada/[0-9a-f-]{36}/foto\.(jpg|png|webp)$');

-- Público: só fotos de depoimentos aprovados. Equipe: todas (para analisar antes de aprovar).
create policy "foto de depoimento aprovado" on storage.objects for select to anon, authenticated
  using (bucket_id = 'depoimentos'
    and exists (select 1 from public.depoimentos d where d.foto = storage.objects.name and d.status = 'aprovado'));
create policy "equipe ve fotos de depoimento" on storage.objects for select to authenticated
  using (bucket_id = 'depoimentos' and (select public.eh_equipe()));

-- Nova versão: aceita a foto (já enviada ao bucket) e não exige mais "quem atendeu".
create or replace function public.enviar_depoimento(dados jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_nota int;
  v_foto text := nullif(dados->>'foto', '');
begin
  if char_length(trim(coalesce(dados->>'nome', ''))) not between 2 and 60 then raise exception 'Informe seu nome' using errcode = '22023'; end if;
  if char_length(trim(coalesce(dados->>'texto', ''))) not between 10 and 500 then raise exception 'Escreva entre 10 e 500 caracteres' using errcode = '22023'; end if;
  v_nota := case when coalesce(dados->>'nota', '') ~ '^[1-5]$' then (dados->>'nota')::int end;
  if v_nota is null then raise exception 'Escolha uma nota de 1 a 5' using errcode = '22023'; end if;
  if v_foto is not null and (
       v_foto !~ '^entrada/[0-9a-f-]{36}/foto\.(jpg|png|webp)$'
       or not exists (select 1 from storage.objects o where o.bucket_id = 'depoimentos' and o.name = v_foto)
       or exists (select 1 from public.depoimentos d where d.foto = v_foto)) then
    raise exception 'Foto inválida' using errcode = '22023';
  end if;
  if (select count(*) from public.depoimentos where status = 'pendente') >= 300 then
    raise exception 'Recebemos muitos depoimentos agora. Tente de novo mais tarde.' using errcode = '54000';
  end if;
  insert into public.depoimentos (nome, texto, nota, foto, cliente_id)
  values (trim(dados->>'nome'), trim(dados->>'texto'), v_nota, v_foto, (select auth.uid()));
end $$;

-- ---------- Orçamento: medidas por partes (frente, traseira, laterais...) ----------
alter table public.orcamentos drop constraint orcamentos_medidas_check;
alter table public.orcamentos add constraint orcamentos_medidas_check check (char_length(medidas) <= 600);
