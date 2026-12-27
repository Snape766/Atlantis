-- ATLANTIS NETWORK: ejecutar en Supabase > SQL Editor.
create extension if not exists pgcrypto;
create type public.member_role as enum ('Dueño','Admin','Mod','Staff','Usuario','VIP');
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text unique not null check (char_length(username) between 3 and 24),
 role public.member_role not null default 'Usuario',
 avatar_url text,
 created_at timestamptz not null default now()
);
create table public.forum_posts (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 title text not null check (char_length(title) between 5 and 100),
 body text not null check (char_length(body) between 10 and 6000),
 category text not null default 'General',
 is_hidden boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.forum_comments (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.forum_posts(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 body text not null check (char_length(body) between 1 and 3000),
 is_hidden boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.site_settings (
 id boolean primary key default true check (id),
 site_name text not null default 'ATLANTIS NETWORK',
 tagline text not null default 'Un mundo por descubrir.',
 logo_url text, favicon_url text, forum_logo_url text, admin_logo_url text, hero_image_url text,
 primary_color text not null default '#0879b5', secondary_color text not null default '#062c4b',
 java_ip text not null default 'play.atlantisnetwork.net', bedrock_ip text not null default 'bedrock.atlantisnetwork.net',
 bedrock_port integer not null default 19132, discord_url text, store_url text,
 updated_at timestamptz not null default now()
);
insert into public.site_settings(id) values(true) on conflict do nothing;
create table public.staff_audit_log (
 id bigint generated always as identity primary key,
 actor_id uuid references public.profiles(id), target_id uuid references public.profiles(id),
 action text not null, details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create or replace function public.current_role() returns public.member_role language sql stable security definer set search_path=public as $$ select role from public.profiles where id=auth.uid() $$;
create or replace function public.can_manage_staff() returns boolean language sql stable security definer set search_path=public as $$ select coalesce(public.current_role() in ('Dueño','Admin'),false) $$;
create or replace function public.can_moderate_forum() returns boolean language sql stable security definer set search_path=public as $$ select coalesce(public.current_role() in ('Dueño','Admin','Mod'),false) $$;
-- Crear perfil automáticamente al registrarse. El rol SIEMPRE se establece en Usuario.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into public.profiles(id,username,role) values(new.id, coalesce(nullif(new.raw_user_meta_data->>'username',''), 'jugador_'||substr(new.id::text,1,8)), 'Usuario'); return new; end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.forum_posts enable row level security;
alter table public.forum_comments enable row level security;
alter table public.site_settings enable row level security;
alter table public.staff_audit_log enable row level security;
create policy "profiles visible" on public.profiles for select using (true);
create policy "edit own profile" on public.profiles for update using (auth.uid()=id) with check (auth.uid()=id and role=(select p.role from public.profiles p where p.id=auth.uid()));
create policy "posts public visible" on public.forum_posts for select using (not is_hidden or public.can_moderate_forum());
create policy "signed users create posts" on public.forum_posts for insert to authenticated with check (auth.uid()=user_id);
create policy "authors or mods update posts" on public.forum_posts for update using (auth.uid()=user_id or public.can_moderate_forum()) with check (auth.uid()=user_id or public.can_moderate_forum());
create policy "authors or mods delete posts" on public.forum_posts for delete using (auth.uid()=user_id or public.can_moderate_forum());
create policy "comments visible" on public.forum_comments for select using (not is_hidden or public.can_moderate_forum());
create policy "signed users comment" on public.forum_comments for insert to authenticated with check (auth.uid()=user_id);
create policy "comment author or mods update" on public.forum_comments for update using (auth.uid()=user_id or public.can_moderate_forum()) with check (auth.uid()=user_id or public.can_moderate_forum());
create policy "comment author or mods delete" on public.forum_comments for delete using (auth.uid()=user_id or public.can_moderate_forum());
create policy "settings public read" on public.site_settings for select using (true);
create policy "owner admin settings update" on public.site_settings for update using (public.can_manage_staff()) with check (public.can_manage_staff());
create policy "audit owner admin read" on public.staff_audit_log for select using (public.can_manage_staff());
create policy "audit owner admin insert" on public.staff_audit_log for insert with check (public.can_manage_staff() and actor_id=auth.uid());
-- Cambios de rol solo mediante la función segura; Admin no puede crear otro Dueño ni cambiar al Dueño.
create or replace function public.set_member_role(target_user uuid, new_role public.member_role) returns void language plpgsql security definer set search_path=public as $$ declare actor_role public.member_role; target_role public.member_role; begin actor_role:=public.current_role(); select role into target_role from public.profiles where id=target_user for update; if actor_role not in ('Dueño','Admin') then raise exception 'No tienes permiso para gestionar roles'; end if; if target_role is null then raise exception 'Usuario no encontrado'; end if; if target_role='Dueño' then raise exception 'El rol Dueño está protegido'; end if; if actor_role='Admin' and new_role in ('Dueño','Admin') then raise exception 'Un Admin no puede asignar roles de administración'; end if; if actor_role='Admin' and target_role='Admin' then raise exception 'Un Admin no puede modificar a otro Admin'; end if; update public.profiles set role=new_role where id=target_user; insert into public.staff_audit_log(actor_id,target_id,action,details) values(auth.uid(),target_user,'role_changed',jsonb_build_object('from',target_role,'to',new_role)); end; $$;
revoke all on function public.set_member_role(uuid,public.member_role) from public;
grant execute on function public.set_member_role(uuid,public.member_role) to authenticated;

-- Guías oficiales: visibles para todos; solo Dueño/Admin pueden publicarlas o editarlas.
create table public.guides (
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
create policy "guides visible to everyone" on public.guides for select using (true);
create policy "owner admin publish guides" on public.guides for insert to authenticated with check (public.can_manage_staff() and author_id=auth.uid());
create policy "owner admin update guides" on public.guides for update to authenticated using (public.can_manage_staff()) with check (public.can_manage_staff());
create policy "owner admin delete guides" on public.guides for delete to authenticated using (public.can_manage_staff());
