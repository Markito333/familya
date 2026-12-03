-- FamilApp · esquema inicial
-- Aplicar con: node --env-file=.env.local scripts/apply-sql.mjs supabase/migrations/0001_init.sql

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Mi familia',
  currency text not null default 'ARS',
  invite_code text not null unique
    default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  family_id uuid references public.families (id) on delete set null,
  display_name text not null,
  role text not null default 'member' check (role in ('admin', 'member')),
  created_at timestamptz not null default now()
);

create index if not exists profiles_family_id_idx on public.profiles (family_id);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  title text not null,
  description text,
  assignee_id uuid references public.profiles (id) on delete set null,
  created_by uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'completed')),
  due_date date,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists tasks_family_id_idx on public.tasks (family_id);

create table if not exists public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  name text not null,
  icon text,
  color text,
  created_at timestamptz not null default now()
);

create index if not exists expense_categories_family_id_idx on public.expense_categories (family_id);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  category_id uuid references public.expense_categories (id) on delete set null,
  description text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  spent_at date not null default current_date,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists expenses_family_id_idx on public.expenses (family_id);
create index if not exists expenses_spent_at_idx on public.expenses (spent_at);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.current_family_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select family_id from public.profiles where id = auth.uid();
$$;

create or replace function public.is_family_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- Trigger: crear perfil al registrarse
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- RPC: crear familia (la familia empieza sin datos)
-- ---------------------------------------------------------------------------

create or replace function public.create_family(p_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_family uuid;
begin
  if v_user is null then
    raise exception 'No autenticado';
  end if;

  if exists (
    select 1 from public.profiles where id = v_user and family_id is not null
  ) then
    raise exception 'El usuario ya pertenece a una familia';
  end if;

  insert into public.families (name, created_by)
  values (coalesce(nullif(trim(p_name), ''), 'Mi familia'), v_user)
  returning id into v_family;

  update public.profiles
  set family_id = v_family, role = 'admin'
  where id = v_user;

  return v_family;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: unirse a una familia con código
-- ---------------------------------------------------------------------------

create or replace function public.join_family(p_invite_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_family uuid;
begin
  if v_user is null then
    raise exception 'No autenticado';
  end if;

  select id into v_family
  from public.families
  where invite_code = upper(trim(p_invite_code));

  if v_family is null then
    raise exception 'Código de invitación no válido';
  end if;

  if exists (
    select 1 from public.profiles where id = v_user and family_id is not null
  ) then
    raise exception 'El usuario ya pertenece a una familia';
  end if;

  update public.profiles
  set family_id = v_family, role = 'member'
  where id = v_user;

  return v_family;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.families enable row level security;
alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.expense_categories enable row level security;
alter table public.expenses enable row level security;

-- families
drop policy if exists "families_select" on public.families;
create policy "families_select" on public.families
  for select using (id = public.current_family_id());

drop policy if exists "families_insert" on public.families;
create policy "families_insert" on public.families
  for insert with check (created_by = auth.uid());

drop policy if exists "families_update" on public.families;
create policy "families_update" on public.families
  for update using (id = public.current_family_id() and public.is_family_admin());

drop policy if exists "families_delete" on public.families;
create policy "families_delete" on public.families
  for delete using (id = public.current_family_id() and public.is_family_admin());

-- profiles
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select using (id = auth.uid() or family_id = public.current_family_id());

drop policy if exists "profiles_insert" on public.profiles;
create policy "profiles_insert" on public.profiles
  for insert with check (id = auth.uid());

drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles
  for update using (
    id = auth.uid()
    or (family_id = public.current_family_id() and public.is_family_admin())
  );

drop policy if exists "profiles_delete" on public.profiles;
create policy "profiles_delete" on public.profiles
  for delete using (id = auth.uid());

-- tasks
drop policy if exists "tasks_select" on public.tasks;
create policy "tasks_select" on public.tasks
  for select using (family_id = public.current_family_id());

drop policy if exists "tasks_insert" on public.tasks;
create policy "tasks_insert" on public.tasks
  for insert with check (family_id = public.current_family_id() and created_by = auth.uid());

drop policy if exists "tasks_update" on public.tasks;
create policy "tasks_update" on public.tasks
  for update using (family_id = public.current_family_id());

drop policy if exists "tasks_delete" on public.tasks;
create policy "tasks_delete" on public.tasks
  for delete using (family_id = public.current_family_id());

-- expense_categories
drop policy if exists "expense_categories_select" on public.expense_categories;
create policy "expense_categories_select" on public.expense_categories
  for select using (family_id = public.current_family_id());

drop policy if exists "expense_categories_insert" on public.expense_categories;
create policy "expense_categories_insert" on public.expense_categories
  for insert with check (family_id = public.current_family_id() and public.is_family_admin());

drop policy if exists "expense_categories_update" on public.expense_categories;
create policy "expense_categories_update" on public.expense_categories
  for update using (family_id = public.current_family_id() and public.is_family_admin());

drop policy if exists "expense_categories_delete" on public.expense_categories;
create policy "expense_categories_delete" on public.expense_categories
  for delete using (family_id = public.current_family_id() and public.is_family_admin());

-- expenses
drop policy if exists "expenses_select" on public.expenses;
create policy "expenses_select" on public.expenses
  for select using (family_id = public.current_family_id());

drop policy if exists "expenses_insert" on public.expenses;
create policy "expenses_insert" on public.expenses
  for insert with check (family_id = public.current_family_id() and created_by = auth.uid());

drop policy if exists "expenses_update" on public.expenses;
create policy "expenses_update" on public.expenses
  for update using (
    family_id = public.current_family_id()
    and (created_by = auth.uid() or public.is_family_admin())
  );

drop policy if exists "expenses_delete" on public.expenses;
create policy "expenses_delete" on public.expenses
  for delete using (
    family_id = public.current_family_id()
    and (created_by = auth.uid() or public.is_family_admin())
  );

-- ---------------------------------------------------------------------------
-- Grants (necesarios si el proyecto tiene los grants por defecto desactivados)
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.families to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select, insert, update, delete on public.expense_categories to authenticated;
grant select, insert, update, delete on public.expenses to authenticated;

grant execute on function public.current_family_id() to authenticated;
grant execute on function public.is_family_admin() to authenticated;
grant execute on function public.create_family(text) to authenticated;
grant execute on function public.join_family(text) to authenticated;
