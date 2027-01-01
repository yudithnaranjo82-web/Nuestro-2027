-- Nuestro 2027 — Supabase schema
-- Ejecuta este archivo en Supabase > SQL Editor DESPUÉS de crear el usuario
-- administrador en Authentication > Users. Sustituye el UUID al final.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  year smallint not null default 2027 check (year = 2027),
  memory_date date not null check (memory_date >= date '2027-01-01' and memory_date <= date '2027-12-31'),
  type text not null check (type in ('memory','together','plan','photo')),
  title text not null check (length(trim(title)) between 1 and 120),
  description text,
  location text,
  image_path text,
  featured boolean not null default false,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists memories_date_idx on public.memories(memory_date);
create index if not exists memories_type_idx on public.memories(type);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists memories_set_updated_at on public.memories;
create trigger memories_set_updated_at before update on public.memories
for each row execute function public.set_updated_at();

create or replace function public.is_authorized_admin()
returns boolean language sql stable security definer
set search_path = '' as $$
  select exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_authorized_admin() from public;
grant execute on function public.is_authorized_admin() to anon, authenticated;

alter table public.admin_users enable row level security;
alter table public.memories enable row level security;

-- No hay políticas de escritura para admin_users: su mantenimiento se hace
-- exclusivamente desde el SQL Editor del propietario del proyecto.
drop policy if exists "Admins can read own admin row" on public.admin_users;
create policy "Admins can read own admin row" on public.admin_users
for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Public can read memories" on public.memories;
create policy "Public can read memories" on public.memories
for select to anon, authenticated using (year = 2027);

drop policy if exists "Authorized admin can insert memories" on public.memories;
create policy "Authorized admin can insert memories" on public.memories
for insert to authenticated
with check (public.is_authorized_admin() and created_by = (select auth.uid()));

drop policy if exists "Authorized admin can update memories" on public.memories;
create policy "Authorized admin can update memories" on public.memories
for update to authenticated
using (public.is_authorized_admin())
with check (public.is_authorized_admin() and created_by = (select auth.uid()));

drop policy if exists "Authorized admin can delete memories" on public.memories;
create policy "Authorized admin can delete memories" on public.memories
for delete to authenticated using (public.is_authorized_admin());

grant select on public.memories to anon, authenticated;
grant insert, update, delete on public.memories to authenticated;
grant select on public.admin_users to authenticated;

-- Bucket público para que Lauren pueda ver fotos sin iniciar sesión.
-- La lectura es pública; las operaciones de escritura exigen admin autorizado
-- y que la carpeta inicial sea el UUID de ese usuario.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('memory-photos', 'memory-photos', true, 12582912,
        array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set public = true, file_size_limit = 12582912,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/avif'];

drop policy if exists "Public can view memory photos" on storage.objects;
create policy "Public can view memory photos" on storage.objects
for select to anon, authenticated using (bucket_id = 'memory-photos');

drop policy if exists "Admin can upload memory photos" on storage.objects;
create policy "Admin can upload memory photos" on storage.objects
for insert to authenticated with check (
  bucket_id = 'memory-photos' and public.is_authorized_admin()
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Admin can update own memory photos" on storage.objects;
create policy "Admin can update own memory photos" on storage.objects
for update to authenticated using (
  bucket_id = 'memory-photos' and public.is_authorized_admin()
  and (storage.foldername(name))[1] = (select auth.uid())::text
) with check (
  bucket_id = 'memory-photos' and public.is_authorized_admin()
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Admin can delete own memory photos" on storage.objects;
create policy "Admin can delete own memory photos" on storage.objects
for delete to authenticated using (
  bucket_id = 'memory-photos' and public.is_authorized_admin()
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

-- PASO FINAL DE AUTORIZACIÓN:
-- 1) Crea primero el usuario en Authentication > Users (Add user).
-- 2) Copia su UUID y ejecuta esta sentencia sustituyendo el texto:
-- insert into public.admin_users (user_id)
-- values ('PEGA-AQUI-EL-UUID-DEL-USUARIO');
--
-- No crees una política de INSERT para admin_users. Nunca publiques service_role.
