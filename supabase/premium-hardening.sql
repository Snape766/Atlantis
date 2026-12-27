-- ATLANTIS NETWORK PREMIUM: refuerzo incremental de seguridad.
-- Ejecutar DESPUÉS de schema.sql, guides-migration.sql y branding-migration.sql.
-- Se puede volver a ejecutar sin duplicar objetos.

-- Evita que un usuario modifique directamente su propio rango desde profiles.
-- Únicamente la RPC set_member_role() puede habilitar un cambio de rango durante
-- su transacción, y la función vuelve a comprobar el rol del actor y del destino.
create or replace function public.guard_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and current_setting('app.role_change_via_rpc', true) is distinct from 'on' then
    raise exception 'Los rangos solo pueden modificarse desde el panel autorizado.';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role
before update on public.profiles
for each row execute procedure public.guard_profile_role_change();

-- La función RPC es la única ruta de cambio de rango. La protección se aplica
-- también en PostgreSQL, aunque alguien intente omitir la interfaz web.
create or replace function public.set_member_role(target_user uuid, new_role public.member_role)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_role public.member_role;
  target_role public.member_role;
begin
  actor_role := public.current_role();
  select role into target_role from public.profiles where id = target_user for update;

  if actor_role not in ('Dueño','Admin') then
    raise exception 'No tienes permiso para gestionar rangos.';
  end if;
  if target_role is null then
    raise exception 'Usuario no encontrado.';
  end if;
  if target_role = 'Dueño' then
    raise exception 'El rol Dueño está protegido.';
  end if;
  if actor_role = 'Admin' and new_role in ('Dueño','Admin') then
    raise exception 'Un Admin no puede asignar rangos de administración.';
  end if;
  if actor_role = 'Admin' and target_role = 'Admin' then
    raise exception 'Un Admin no puede modificar a otro Admin.';
  end if;

  perform set_config('app.role_change_via_rpc', 'on', true);
  update public.profiles set role = new_role where id = target_user;
  insert into public.staff_audit_log(actor_id,target_id,action,details)
  values(auth.uid(),target_user,'role_changed',jsonb_build_object('from',target_role,'to',new_role));
end;
$$;
revoke all on function public.set_member_role(uuid,public.member_role) from public;
grant execute on function public.set_member_role(uuid,public.member_role) to authenticated;

-- Evita depender de una subconsulta sobre la misma tabla en WITH CHECK.
-- El trigger anterior conserva la protección de la columna role.
drop policy if exists "edit own profile" on public.profiles;
drop policy if exists "edit own profile fields" on public.profiles;
create policy "edit own profile fields" on public.profiles
for update to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

-- Índices para las consultas más frecuentes del foro y del centro de conocimiento.
create index if not exists forum_posts_created_at_idx on public.forum_posts (created_at desc);
create index if not exists forum_posts_category_created_idx on public.forum_posts (category, created_at desc);
create index if not exists forum_comments_post_created_idx on public.forum_comments (post_id, created_at asc);
create index if not exists guides_created_at_idx on public.guides (created_at desc);

-- Un autor puede eliminar su publicación, pero no cambiar los campos de moderación.
drop policy if exists "authors or mods update posts" on public.forum_posts;
drop policy if exists "mods update posts" on public.forum_posts;
create policy "mods update posts" on public.forum_posts
for update to authenticated
using (public.can_moderate_forum())
with check (public.can_moderate_forum());

-- Las respuestas siguen la misma regla para proteger su estado de moderación.
drop policy if exists "comment author or mods update" on public.forum_comments;
drop policy if exists "mods update comments" on public.forum_comments;
create policy "mods update comments" on public.forum_comments
for update to authenticated
using (public.can_moderate_forum())
with check (public.can_moderate_forum());
