-- ATLANTIS NETWORK: identidad visual y almacenamiento seguro.
-- Ejecutar una sola vez en Supabase > SQL Editor.

insert into public.site_settings(id) values (true) on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-assets', 'site-assets', true, 3145728,
  array['image/png','image/jpeg','image/webp','image/x-icon','image/vnd.microsoft.icon']::text[])
on conflict (id) do update set public = true, file_size_limit = 3145728,
  allowed_mime_types = excluded.allowed_mime_types;

-- Cualquiera puede ver los recursos de marca; solo Dueño/Admin pueden subir,
-- reemplazar o borrar archivos. La autorización se valida en PostgreSQL.
drop policy if exists "site assets public read" on storage.objects;
drop policy if exists "site assets managers upload" on storage.objects;
drop policy if exists "site assets managers update" on storage.objects;
drop policy if exists "site assets managers delete" on storage.objects;

create policy "site assets public read" on storage.objects
for select using (bucket_id = 'site-assets');

create policy "site assets managers upload" on storage.objects
for insert to authenticated
with check (bucket_id = 'site-assets' and public.can_manage_staff());

create policy "site assets managers update" on storage.objects
for update to authenticated
using (bucket_id = 'site-assets' and public.can_manage_staff())
with check (bucket_id = 'site-assets' and public.can_manage_staff());

create policy "site assets managers delete" on storage.objects
for delete to authenticated
using (bucket_id = 'site-assets' and public.can_manage_staff());
