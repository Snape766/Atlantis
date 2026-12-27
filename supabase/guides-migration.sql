-- Ejecuta este archivo si ya habías ejecutado schema.sql anteriormente.
create table if not exists public.guides (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null references public.profiles(id) on delete restrict,
 title text not null check (char_length(title) between 5 and 120),
 summary text not null check (char_length(summary) between 10 and 220),
 category text not null default 'Primeros pasos',
 content text not null check (char_length(content) between 20 and 12000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.guides enable row level security;
drop policy if exists "guides visible to everyone" on public.guides;
drop policy if exists "owner admin publish guides" on public.guides;
drop policy if exists "owner admin update guides" on public.guides;
drop policy if exists "owner admin delete guides" on public.guides;
create policy "guides visible to everyone" on public.guides for select using (true);
create policy "owner admin publish guides" on public.guides for insert to authenticated with check (public.can_manage_staff() and author_id=auth.uid());
create policy "owner admin update guides" on public.guides for update to authenticated using (public.can_manage_staff()) with check (public.can_manage_staff());
create policy "owner admin delete guides" on public.guides for delete to authenticated using (public.can_manage_staff());
