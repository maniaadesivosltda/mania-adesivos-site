-- Senha do administrador para as contas da equipe.
-- Cada funcionário (atendimento ou produção) tem a própria senha, que só ele sabe, e pode ter uma
-- segunda senha definida pelo administrador, para ele entrar na conta sem pedir a do funcionário.
-- A segunda senha fica só como hash bcrypt (pgcrypto) e nunca sai do banco; quem confere é a
-- Edge Function login-equipe, que tem limite de tentativas e registra cada entrada.

create extension if not exists pgcrypto with schema extensions;

create table public.senhas_admin_equipe (
  perfil_id uuid primary key references public.perfis (id) on delete cascade,
  hash text not null,
  definida_por uuid references public.perfis (id) on delete set null,
  atualizada_em timestamptz not null default now()
);
alter table public.senhas_admin_equipe enable row level security;
-- Sem políticas: só a chave de serviço (Edge Functions) lê e grava.

-- Tentativas erradas por e-mail (5 erros = 15 minutos bloqueado), como no login por CPF.
create table public.tentativas_login_equipe (
  email text primary key,
  falhas int not null default 0,
  bloqueado_ate timestamptz,
  atualizado_em timestamptz not null default now()
);
alter table public.tentativas_login_equipe enable row level security;

alter table public.registro_acessos_equipe drop constraint registro_acessos_equipe_acao_check;
alter table public.registro_acessos_equipe add constraint registro_acessos_equipe_acao_check
  check (acao in ('convite', 'ligado', 'senha_definida', 'senha_admin_definida', 'senha_admin_removida', 'entrada_admin', 'acesso_removido'));

/** Grava (ou troca) a senha do administrador de uma conta da equipe. */
create function public.definir_senha_admin(perfil uuid, senha text, por uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if char_length(senha) < 8 or char_length(senha) > 72 then
    raise exception 'Senha fora do tamanho permitido';
  end if;
  insert into public.senhas_admin_equipe (perfil_id, hash, definida_por, atualizada_em)
  values (perfil, extensions.crypt(senha, extensions.gen_salt('bf', 10)), por, now())
  on conflict (perfil_id) do update set hash = excluded.hash, definida_por = excluded.definida_por, atualizada_em = now();
end $$;

/** Confere e-mail + senha do administrador. Devolve o perfil só se for da equipe (não admin), ativo e a senha bater. */
create function public.conferir_senha_admin(email text, senha text) returns uuid
language sql stable security definer set search_path = '' as $$
  select p.id
  from public.perfis p
  join public.senhas_admin_equipe s on s.perfil_id = p.id
  where p.email = lower(trim(conferir_senha_admin.email))
    and p.ativo and p.papel in ('atendimento', 'producao')
    and s.hash = extensions.crypt(conferir_senha_admin.senha, s.hash)
$$;

revoke execute on function public.definir_senha_admin(uuid, text, uuid) from public, anon, authenticated;
revoke execute on function public.conferir_senha_admin(text, text) from public, anon, authenticated;
grant execute on function public.definir_senha_admin(uuid, text, uuid) to service_role;
grant execute on function public.conferir_senha_admin(text, text) to service_role;

-- O painel mostra se a conta já tem a senha do administrador (nunca a senha).
drop function public.acessos_equipe();
create function public.acessos_equipe()
returns table (funcionario_id text, perfil_id uuid, email text, papel public.papel_usuario,
               convite_aceito boolean, ultimo_acesso timestamptz, senha_admin_em timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.eh_admin() then
    raise exception 'Só o administrador vê os acessos da equipe';
  end if;
  return query
    select f.id, p.id, p.email, p.papel, u.encrypted_password is not null and u.encrypted_password <> '',
           u.last_sign_in_at, s.atualizada_em
    from public.funcionarios f
    left join public.perfis p on p.id = f.perfil_id
    left join auth.users u on u.id = f.perfil_id
    left join public.senhas_admin_equipe s on s.perfil_id = f.perfil_id
    order by f.ordem;
end $$;
revoke execute on function public.acessos_equipe() from public, anon;
grant execute on function public.acessos_equipe() to authenticated;
