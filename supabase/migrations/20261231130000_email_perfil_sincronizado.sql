-- O e-mail do perfil acompanha o da conta.
-- Quando alguém troca o e-mail (Configurações, ou o administrador pelo painel → Equipe → "Trocar e-mail"),
-- o Supabase muda auth.users; o perfil guardava uma cópia que ficava velha. Os logins por CPF e com a
-- senha do administrador procuram a conta por perfis.email, então a cópia precisa seguir a conta.
-- A senha do administrador é ligada à conta (perfil_id), não ao e-mail: continua valendo com o e-mail novo.

create function public.sincronizar_email_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.perfis set email = lower(new.email) where id = new.id;
  return new;
end $$;

create trigger ao_trocar_email after update of email on auth.users
  for each row when (new.email is distinct from old.email)
  execute function public.sincronizar_email_perfil();

-- Acerta quem já tinha trocado antes deste ajuste.
update public.perfis p set email = lower(u.email)
from auth.users u
where u.id = p.id and u.email is not null and p.email is distinct from lower(u.email);

alter table public.registro_acessos_equipe drop constraint registro_acessos_equipe_acao_check;
alter table public.registro_acessos_equipe add constraint registro_acessos_equipe_acao_check
  check (acao in ('convite', 'ligado', 'senha_definida', 'senha_admin_definida', 'senha_admin_removida',
                  'entrada_admin', 'email_trocado', 'acesso_removido'));

/** A conta já tem senha própria? (para a troca de e-mail saber se manda o link de criar senha) */
create function public.conta_tem_senha(perfil uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select encrypted_password is not null and encrypted_password <> '' from auth.users where id = perfil), false)
$$;
revoke execute on function public.conta_tem_senha(uuid) from public, anon, authenticated;
grant execute on function public.conta_tem_senha(uuid) to service_role;
