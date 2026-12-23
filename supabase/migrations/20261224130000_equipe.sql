-- Painel da equipe (admin, atendimento, produção): ver todos os pedidos, orçamentos e clientes
-- e mudar o status. O papel vem de public.perfis e só muda pelo SQL/Studio (trigger proteger_perfil).

create function public.eh_equipe() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis p
    where p.id = (select auth.uid()) and p.ativo and p.papel in ('admin', 'atendimento', 'producao')
  )
$$;
revoke execute on function public.eh_equipe() from public, anon;
grant execute on function public.eh_equipe() to authenticated;

create policy "equipe: ver pedidos" on public.pedidos for select to authenticated using ((select public.eh_equipe()));
create policy "equipe: ver itens" on public.pedido_itens for select to authenticated using ((select public.eh_equipe()));
create policy "equipe: ver orçamentos" on public.orcamentos for select to authenticated using ((select public.eh_equipe()));
create policy "equipe: ver perfis" on public.perfis for select to authenticated using ((select public.eh_equipe()));

-- Status só por esta função: confere a equipe e os valores permitidos (as tabelas já têm check).
create or replace function public.alterar_status(tipo text, registro uuid, novo_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_equipe() then
    raise exception 'Acesso restrito à equipe' using errcode = '42501';
  end if;
  if not (tipo = 'pedido' and novo_status in ('novo', 'em_atendimento', 'em_producao', 'pronto', 'entregue', 'cancelado'))
     and not (tipo = 'orcamento' and novo_status in ('novo', 'respondido', 'aprovado', 'recusado')) then
    raise exception 'Status inválido' using errcode = '22023';
  end if;
  if tipo = 'pedido' then
    update public.pedidos set status = novo_status where id = registro;
  elsif tipo = 'orcamento' then
    update public.orcamentos set status = novo_status where id = registro;
  else
    raise exception 'Tipo inválido';
  end if;
  if not found then
    raise exception 'Registro não encontrado';
  end if;
end $$;
revoke execute on function public.alterar_status(text, uuid, text) from public, anon;
grant execute on function public.alterar_status(text, uuid, text) to authenticated;
