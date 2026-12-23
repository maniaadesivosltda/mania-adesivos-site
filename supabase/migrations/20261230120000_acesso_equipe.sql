-- Acesso da equipe ao painel: o administrador liga um e-mail à ficha do funcionário (convite),
-- define uma senha quando precisa entrar na conta dele ou remove o acesso.
-- Quem faz as três ações é a Edge Function equipe-acesso (chave de serviço), que confere eh_admin().
-- Tudo fica registrado em registro_acessos_equipe, que só o administrador lê.

create table public.registro_acessos_equipe (
  id bigint generated always as identity primary key,
  feito_por uuid references public.perfis (id) on delete set null,
  funcionario_id text references public.funcionarios (id) on delete set null,
  email text not null check (char_length(email) <= 254),
  acao text not null check (acao in ('convite', 'ligado', 'senha_definida', 'acesso_removido')),
  criado_em timestamptz not null default now()
);
create index registro_acessos_equipe_funcionario_idx on public.registro_acessos_equipe (funcionario_id, criado_em desc);

alter table public.registro_acessos_equipe enable row level security;
-- Só leitura, e só para o administrador. Ninguém grava pelo navegador (a função usa a chave de serviço).
create policy "registro de acessos: admin lê" on public.registro_acessos_equipe for select to authenticated
  using ((select public.eh_admin()));

-- Situação do acesso de cada funcionário (para o painel). perfil_id e e-mail não são públicos:
-- a leitura aberta de funcionarios não mostra a ligação; esta função só responde ao administrador.
create function public.acessos_equipe()
returns table (funcionario_id text, perfil_id uuid, email text, papel public.papel_usuario,
               convite_aceito boolean, ultimo_acesso timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.eh_admin() then
    raise exception 'Só o administrador vê os acessos da equipe';
  end if;
  return query
    select f.id, p.id, p.email, p.papel, u.email_confirmed_at is not null, u.last_sign_in_at
    from public.funcionarios f
    left join public.perfis p on p.id = f.perfil_id
    left join auth.users u on u.id = f.perfil_id
    order by f.ordem;
end $$;
revoke execute on function public.acessos_equipe() from public, anon;
grant execute on function public.acessos_equipe() to authenticated;
