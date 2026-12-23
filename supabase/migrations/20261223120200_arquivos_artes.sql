-- Bucket privado para as artes enviadas pelos clientes.
-- Visitante só envia para entrada/<uuid>/...; não lista, não lê, não apaga.
-- Local: os arquivos ficam no Docker deste PC. Produção: destino definido em docs/DECISIONS.md (Google Drive).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('artes', 'artes', false, 26214400,
        array['application/pdf', 'image/svg+xml', 'image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "visitante envia arte" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'artes' and name ~ '^entrada/[0-9a-f-]{36}/[^/]{1,120}$');
