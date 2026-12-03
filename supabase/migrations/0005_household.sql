-- FamilApp · notas, contactos, compras, recetas, salud y viajes
-- Aplicar con: node --env-file=.env.local scripts/apply-sql.mjs supabase/migrations/0005_household.sql

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 120),
  body text not null default '',
  pinned boolean not null default false,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notes_family_id_idx on public.notes (family_id);
create index if not exists notes_pinned_idx on public.notes (family_id, pinned, updated_at desc);

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 100),
  phone text,
  email text,
  relationship text,
  notes text,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists contacts_family_id_idx on public.contacts (family_id);
create index if not exists contacts_name_idx on public.contacts (family_id, name);

create table if not exists public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  quantity text not null default '1',
  checked boolean not null default false,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists shopping_items_family_id_idx on public.shopping_items (family_id);
create index if not exists shopping_items_checked_idx on public.shopping_items (family_id, checked);

create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 120),
  description text,
  ingredients text not null default '',
  steps text not null default '',
  servings int not null default 1 check (servings between 1 and 99),
  prep_minutes int not null default 0 check (prep_minutes between 0 and 1440),
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists recipes_family_id_idx on public.recipes (family_id);
create index if not exists recipes_title_idx on public.recipes (family_id, title);

create table if not exists public.health_records (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 120),
  kind text not null default 'appointment'
    check (kind in ('appointment', 'medication', 'symptom', 'other')),
  member_id uuid references public.profiles (id) on delete set null,
  record_date date not null default current_date,
  notes text,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists health_records_family_id_idx on public.health_records (family_id);
create index if not exists health_records_date_idx on public.health_records (family_id, record_date desc);

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  destination text not null check (length(trim(destination)) between 1 and 120),
  start_date date not null,
  end_date date not null,
  budget numeric(12, 2) not null default 0 check (budget >= 0),
  notes text,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create index if not exists trips_family_id_idx on public.trips (family_id);
create index if not exists trips_start_date_idx on public.trips (family_id, start_date);

alter table public.notes enable row level security;
alter table public.contacts enable row level security;
alter table public.shopping_items enable row level security;
alter table public.recipes enable row level security;
alter table public.health_records enable row level security;
alter table public.trips enable row level security;

drop policy if exists "notes_select" on public.notes;
create policy "notes_select" on public.notes
  for select using (family_id = public.current_family_id());
drop policy if exists "notes_insert" on public.notes;
create policy "notes_insert" on public.notes
  for insert with check (family_id = public.current_family_id() and created_by = auth.uid());
drop policy if exists "notes_update" on public.notes;
create policy "notes_update" on public.notes
  for update using (family_id = public.current_family_id());
drop policy if exists "notes_delete" on public.notes;
create policy "notes_delete" on public.notes
  for delete using (family_id = public.current_family_id());

drop policy if exists "contacts_select" on public.contacts;
create policy "contacts_select" on public.contacts
  for select using (family_id = public.current_family_id());
drop policy if exists "contacts_insert" on public.contacts;
create policy "contacts_insert" on public.contacts
  for insert with check (family_id = public.current_family_id() and created_by = auth.uid());
drop policy if exists "contacts_update" on public.contacts;
create policy "contacts_update" on public.contacts
  for update using (family_id = public.current_family_id());
drop policy if exists "contacts_delete" on public.contacts;
create policy "contacts_delete" on public.contacts
  for delete using (family_id = public.current_family_id());

drop policy if exists "shopping_items_select" on public.shopping_items;
create policy "shopping_items_select" on public.shopping_items
  for select using (family_id = public.current_family_id());
drop policy if exists "shopping_items_insert" on public.shopping_items;
create policy "shopping_items_insert" on public.shopping_items
  for insert with check (family_id = public.current_family_id() and created_by = auth.uid());
drop policy if exists "shopping_items_update" on public.shopping_items;
create policy "shopping_items_update" on public.shopping_items
  for update using (family_id = public.current_family_id());
drop policy if exists "shopping_items_delete" on public.shopping_items;
create policy "shopping_items_delete" on public.shopping_items
  for delete using (family_id = public.current_family_id());

drop policy if exists "recipes_select" on public.recipes;
create policy "recipes_select" on public.recipes
  for select using (family_id = public.current_family_id());
drop policy if exists "recipes_insert" on public.recipes;
create policy "recipes_insert" on public.recipes
  for insert with check (family_id = public.current_family_id() and created_by = auth.uid());
drop policy if exists "recipes_update" on public.recipes;
create policy "recipes_update" on public.recipes
  for update using (family_id = public.current_family_id());
drop policy if exists "recipes_delete" on public.recipes;
create policy "recipes_delete" on public.recipes
  for delete using (family_id = public.current_family_id());

drop policy if exists "health_records_select" on public.health_records;
create policy "health_records_select" on public.health_records
  for select using (family_id = public.current_family_id());
drop policy if exists "health_records_insert" on public.health_records;
create policy "health_records_insert" on public.health_records
  for insert with check (family_id = public.current_family_id() and created_by = auth.uid());
drop policy if exists "health_records_update" on public.health_records;
create policy "health_records_update" on public.health_records
  for update using (family_id = public.current_family_id());
drop policy if exists "health_records_delete" on public.health_records;
create policy "health_records_delete" on public.health_records
  for delete using (family_id = public.current_family_id());

drop policy if exists "trips_select" on public.trips;
create policy "trips_select" on public.trips
  for select using (family_id = public.current_family_id());
drop policy if exists "trips_insert" on public.trips;
create policy "trips_insert" on public.trips
  for insert with check (family_id = public.current_family_id() and created_by = auth.uid());
drop policy if exists "trips_update" on public.trips;
create policy "trips_update" on public.trips
  for update using (family_id = public.current_family_id());
drop policy if exists "trips_delete" on public.trips;
create policy "trips_delete" on public.trips
  for delete using (family_id = public.current_family_id());

grant select, insert, update, delete on public.notes to authenticated;
grant select, insert, update, delete on public.contacts to authenticated;
grant select, insert, update, delete on public.shopping_items to authenticated;
grant select, insert, update, delete on public.recipes to authenticated;
grant select, insert, update, delete on public.health_records to authenticated;
grant select, insert, update, delete on public.trips to authenticated;

create or replace function public.set_usd_rate(p_rate numeric)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_family uuid := public.current_family_id();
begin
  if v_family is null then
    raise exception 'Sin familia';
  end if;

  if not public.is_family_admin() then
    raise exception 'Solo un administrador puede cambiar la tasa de cambio';
  end if;

  if p_rate is null or p_rate <= 0 then
    raise exception 'Tasa de cambio inválida';
  end if;

  update public.families set usd_rate = p_rate where id = v_family;
end;
$$;

grant execute on function public.set_usd_rate(numeric) to authenticated;
