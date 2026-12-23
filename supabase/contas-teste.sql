-- Contas de TESTE, só para o banco LOCAL (dados fictícios). Roda junto com o seed em `npm run db:seed`.
-- Nunca aplicar este arquivo num banco na nuvem: as senhas estão escritas aqui.
-- Pode rodar de novo sem duplicar (pula quem já existe e só reaplica o papel).
do $$
declare c record;
begin
  for c in select * from (values
    ('00000000-0000-4000-a000-000000000001'::uuid, 'cliente@example.com', 'Cliente2026', 'Cliente Teste', '5531911112222', '12345678909', 'cliente'),
    ('00000000-0000-4000-a000-000000000002'::uuid, 'admin@example.com',   'Admin2026',   'Admin Teste',   '5531933334444', '11144477735', 'admin')
  ) as t(id, email, senha, nome, telefone, cpf, papel)
  loop
    if not exists (select 1 from auth.users u where u.email = c.email) then
      insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change_token_new, email_change,
        email_change_token_current, phone_change, phone_change_token, reauthentication_token)
      values (
        '00000000-0000-0000-0000-000000000000', c.id, 'authenticated', 'authenticated', c.email,
        extensions.crypt(c.senha, extensions.gen_salt('bf')), now(),
        '{"provider":"email","providers":["email"]}',
        jsonb_build_object('nome', c.nome, 'telefone', c.telefone, 'cpf', c.cpf, 'termos_aceitos_em', now()),
        now(), now(), '', '', '', '', '', '', '', '');
      insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
      values (gen_random_uuid(), c.id, c.id::text, 'email',
        jsonb_build_object('sub', c.id::text, 'email', c.email, 'email_verified', true), now(), now(), now());
    end if;
    update public.perfis set papel = c.papel::public.papel_usuario where email = c.email;
  end loop;
end $$;
