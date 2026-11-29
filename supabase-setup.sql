create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  role text not null default 'tier2',
  created_at timestamptz not null default now()
);

alter table public.profiles drop constraint if exists profiles_role_check;
update public.profiles set role = 'tier3_manager' where role = 'tier1';
alter table public.profiles alter column role set default 'tier2';
alter table public.profiles add constraint profiles_role_check check (role in ('tier2', 'tier3', 'tier3_manager'));

create table if not exists public.app_records (
  id text primary key,
  payload jsonb not null,
  created_by uuid not null default auth.uid() references auth.users (id),
  updated_at timestamptz not null default now()
);

create index if not exists app_records_created_by_idx on public.app_records (created_by);

create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_tier3_manager()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(public.current_app_role() = 'tier3_manager', false)
$$;

create or replace function public.is_tier1()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.is_tier3_manager()
$$;

revoke all on function public.current_app_role() from public, anon;
revoke all on function public.is_tier3_manager() from public, anon;
revoke all on function public.is_tier1() from public, anon;
grant execute on function public.current_app_role() to authenticated;
grant execute on function public.is_tier3_manager() to authenticated;
grant execute on function public.is_tier1() to authenticated;

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

insert into public.profiles (id, email, display_name)
select
  id,
  email,
  coalesce(raw_user_meta_data ->> 'display_name', raw_user_meta_data ->> 'name')
from auth.users
on conflict (id) do update set email = excluded.email;

insert into public.profiles (id, email, display_name, role)
select
  id,
  email,
  coalesce(raw_user_meta_data ->> 'display_name', raw_user_meta_data ->> 'name'),
  'tier3_manager'
from auth.users
where lower(email) = lower('s.barbosa.galaxy@gmail.com')
on conflict (id) do update
set email = excluded.email,
    role = 'tier3_manager';

alter table public.profiles enable row level security;
alter table public.app_records enable row level security;

drop policy if exists "profiles_select_self_or_tier1" on public.profiles;
create policy "profiles_select_self_or_tier1"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_tier3_manager());

drop policy if exists "profiles_update_tier1" on public.profiles;
create policy "profiles_update_tier1"
  on public.profiles for update to authenticated
  using (public.is_tier3_manager())
  with check (public.is_tier3_manager());

drop policy if exists "records_select_by_tier" on public.app_records;
create policy "records_select_by_tier"
  on public.app_records for select to authenticated
  using (
    public.is_tier3_manager()
    or (
      public.current_app_role() = 'tier3'
      and coalesce(payload ->> 'confidentiality', 'Intern') not in ('Vertraulich', 'Restricted')
    )
    or created_by = auth.uid()
    or (
      payload ->> 'module' in ('documents', 'guidelines', 'processes')
      and payload ->> 'confidentiality' = 'Öffentlich'
      and payload ->> 'status' in ('Genehmigt', 'Abgeschlossen')
    )
  );

drop policy if exists "records_insert_by_tier" on public.app_records;
create policy "records_insert_by_tier"
  on public.app_records for insert to authenticated
  with check (
    public.is_tier3_manager()
    or (
      public.current_app_role() in ('tier2', 'tier3')
      and created_by = auth.uid()
      and (
        (
          payload ->> 'module' in ('applications', 'cases', 'documents')
          and payload ->> 'status' = 'In Prüfung'
          and payload ->> 'confidentiality' is distinct from 'Öffentlich'
        )
        or payload ->> 'module' = 'quickdocs'
      )
    )
  );

drop policy if exists "records_update_by_tier" on public.app_records;
create policy "records_update_by_tier"
  on public.app_records for update to authenticated
  using (public.is_tier3_manager() or (created_by = auth.uid() and public.current_app_role() in ('tier2', 'tier3')))
  with check (
    public.is_tier3_manager()
    or (
      created_by = auth.uid()
      and public.current_app_role() in ('tier2', 'tier3')
      and (
        (
          payload ->> 'module' in ('applications', 'cases', 'documents')
          and payload ->> 'status' in ('Entwurf', 'Offen', 'In Prüfung')
          and payload ->> 'confidentiality' is distinct from 'Öffentlich'
        )
        or payload ->> 'module' = 'quickdocs'
      )
    )
  );

drop policy if exists "records_delete_tier1" on public.app_records;
create policy "records_delete_tier1"
  on public.app_records for delete to authenticated
  using (
    public.is_tier3_manager()
    or (created_by = auth.uid() and public.current_app_role() in ('tier2', 'tier3') and payload ->> 'module' = 'quickdocs')
  );

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.app_records to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'app_records'
  ) then
    alter publication supabase_realtime add table public.app_records;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;
end;
$$;

-- Existing tier1 users are migrated to tier3_manager when this script runs.
-- The account s.barbosa.galaxy@gmail.com is assigned tier3_manager above.
-- After that, manage role assignments in the app's Benutzer & Rollen page.

select email, role
from public.profiles
where lower(email) = lower('s.barbosa.galaxy@gmail.com');