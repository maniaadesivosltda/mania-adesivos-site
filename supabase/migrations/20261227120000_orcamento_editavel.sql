-- Formulário de orçamento editável no painel: cada serviço sob medida tem ícone, se aparece no
-- formulário e a configuração (categorias, partes com tamanhos prontos, quantidade e campo extra).

alter table public.areas
  add column icone text not null default 'outro' check (icone ~ '^[a-z0-9-]{1,40}$'),
  add column ativo boolean not null default true,
  add column orcamento jsonb not null default '{}'::jsonb;
grant select on public.areas to anon, authenticated;

-- Confere o formato da configuração (o navegador já limpa; aqui é a garantia).
create function public.orcamento_config_valida(c jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  item jsonb;
  tam jsonb;
  q jsonb := c->'quantidade';
begin
  if jsonb_typeof(c) <> 'object' or pg_column_size(c) > 30000 then return false; end if;
  if c ? 'categorias' and c->'categorias' <> 'null'::jsonb then
    if jsonb_typeof(c->'categorias'->'opcoes') <> 'array' or jsonb_array_length(c->'categorias'->'opcoes') > 30 then return false; end if;
    if char_length(coalesce(c->'categorias'->>'rotulo', '')) not between 1 and 40 then return false; end if;
    for item in select * from jsonb_array_elements(c->'categorias'->'opcoes') loop
      if char_length(coalesce(item->>'nome', '')) not between 1 and 40 or coalesce(item->>'icone', '') !~ '^[a-z0-9-]{1,40}$' then return false; end if;
    end loop;
  end if;
  if c ? 'partes' then
    if jsonb_typeof(c->'partes') <> 'array' or jsonb_array_length(c->'partes') > 30 then return false; end if;
    for item in select * from jsonb_array_elements(c->'partes') loop
      if char_length(coalesce(item->>'nome', '')) not between 1 and 60 or coalesce(item->>'icone', '') !~ '^[a-z0-9-]{1,40}$' then return false; end if;
      if jsonb_typeof(item->'tamanhos') <> 'array' or jsonb_array_length(item->'tamanhos') > 20 then return false; end if;
      for tam in select * from jsonb_array_elements(item->'tamanhos') loop
        if char_length(coalesce(tam->>'nome', '')) not between 1 and 40
           or jsonb_typeof(tam->'largura') <> 'number' or jsonb_typeof(tam->'altura') <> 'number'
           or (tam->>'largura')::numeric not between 0.1 and 10000 or (tam->>'altura')::numeric not between 0.1 and 10000 then
          return false;
        end if;
      end loop;
    end loop;
  end if;
  if q is not null and q <> 'null'::jsonb then
    if jsonb_typeof(q->'opcoes') <> 'array' or jsonb_array_length(q->'opcoes') > 20
       or jsonb_typeof(q->'minimo') <> 'number' or jsonb_typeof(q->'maximo') <> 'number'
       or (q->>'minimo')::numeric < 1 or (q->>'maximo')::numeric > 1000000 or (q->>'minimo')::numeric > (q->>'maximo')::numeric
       or char_length(coalesce(q->>'rotulo', '')) not between 1 and 40 then
      return false;
    end if;
  end if;
  if c ? 'extra' and c->'extra' <> 'null'::jsonb and char_length(coalesce(c->'extra'->>'rotulo', '')) not between 1 and 40 then return false; end if;
  return true;
end $$;

alter table public.areas add constraint areas_orcamento_valido check (public.orcamento_config_valida(orcamento));

-- Só o administrador: cria (sem id) ou altera um serviço sob medida.
create function public.salvar_servico_orcamento(dados jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_id text := nullif(dados->>'id', '');
  v_nome text := trim(coalesce(dados->>'nome', ''));
begin
  if not public.eh_admin() then raise exception 'Só o administrador edita o orçamento' using errcode = '42501'; end if;
  if char_length(v_nome) not between 2 and 80 then raise exception 'Nome do serviço inválido' using errcode = '22023'; end if;
  if coalesce(dados->>'icone', '') !~ '^[a-z0-9-]{1,40}$' then raise exception 'Ícone inválido' using errcode = '22023'; end if;
  if not public.orcamento_config_valida(coalesce(dados->'orcamento', '{}'::jsonb)) then raise exception 'Configuração inválida' using errcode = '22023'; end if;
  if exists (select 1 from public.areas a where a.nome = v_nome and a.id is distinct from v_id) then
    raise exception 'Já existe um serviço com esse nome' using errcode = '23505';
  end if;

  if v_id is null then
    v_id := left(trim(both '-' from regexp_replace(lower(translate(v_nome,
      'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn')), '[^a-z0-9]+', '-', 'g')), 40);
    if v_id = '' or exists (select 1 from public.areas a where a.id = v_id) then v_id := v_id || '-' || substr(md5(random()::text), 1, 4); end if;
    insert into public.areas (id, nome, grupo, icone, ativo, orcamento, ordem)
    values (v_id, v_nome, 'sob-medida', dados->>'icone', coalesce((dados->>'ativo')::boolean, true), coalesce(dados->'orcamento', '{}'::jsonb),
            (select coalesce(max(a.ordem), 0) + 1 from public.areas a));
  else
    update public.areas set nome = v_nome, icone = dados->>'icone', ativo = coalesce((dados->>'ativo')::boolean, true),
      orcamento = coalesce(dados->'orcamento', '{}'::jsonb)
    where id = v_id and grupo = 'sob-medida';
    if not found then raise exception 'Serviço não encontrado'; end if;
  end if;
  return v_id;
end $$;
revoke execute on function public.salvar_servico_orcamento(jsonb) from public, anon;
grant execute on function public.salvar_servico_orcamento(jsonb) to authenticated;

-- Orçamento: o serviço "Outro: …" (texto livre) também é aceito; medidas detalhadas por parte.
alter table public.orcamentos drop constraint orcamentos_medidas_check;
alter table public.orcamentos add constraint orcamentos_medidas_check check (char_length(medidas) <= 1500);
