-- FamilApp · finanzas (cuentas, entradas y gastos fijos)
-- Aplicar con: node --env-file=.env.local scripts/apply-sql.mjs supabase/migrations/0002_finance.sql

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  name text not null,
  icon text not null default 'wallet',
  color text not null default '#4FB3A6',
  initial_amount numeric(12, 2) not null default 0,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists accounts_family_id_idx on public.accounts (family_id);

create table if not exists public.incomes (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  account_id uuid references public.accounts (id) on delete set null,
  description text not null,
  amount numeric(12, 2) not null check (amount > 0),
  received_at date not null default current_date,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists incomes_family_id_idx on public.incomes (family_id);
create index if not exists incomes_received_at_idx on public.incomes (received_at);

create table if not exists public.fixed_expenses (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  account_id uuid references public.accounts (id) on delete set null,
  name text not null,
  amount numeric(12, 2) not null check (amount > 0),
  day_of_month int not null default 1 check (day_of_month between 1 and 31),
  active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists fixed_expenses_family_id_idx on public.fixed_expenses (family_id);

alter table public.expenses
  add column if not exists account_id uuid references public.accounts (id) on delete set null;

create index if not exists expenses_account_id_idx on public.expenses (account_id);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.accounts enable row level security;
alter table public.incomes enable row level security;
alter table public.fixed_expenses enable row level security;

-- accounts
drop policy if exists "accounts_select" on public.accounts;
create policy "accounts_select" on public.accounts
  for select using (family_id = public.current_family_id());

drop policy if exists "accounts_insert" on public.accounts;
create policy "accounts_insert" on public.accounts
  for insert with check (family_id = public.current_family_id() and created_by = auth.uid());

drop policy if exists "accounts_update" on public.accounts;
create policy "accounts_update" on public.accounts
  for update using (family_id = public.current_family_id());

drop policy if exists "accounts_delete" on public.accounts;
create policy "accounts_delete" on public.accounts
  for delete using (family_id = public.current_family_id());

-- incomes
drop policy if exists "incomes_select" on public.incomes;
create policy "incomes_select" on public.incomes
  for select using (family_id = public.current_family_id());

drop policy if exists "incomes_insert" on public.incomes;
create policy "incomes_insert" on public.incomes
  for insert with check (family_id = public.current_family_id() and created_by = auth.uid());

drop policy if exists "incomes_update" on public.incomes;
create policy "incomes_update" on public.incomes
  for update using (family_id = public.current_family_id());

drop policy if exists "incomes_delete" on public.incomes;
create policy "incomes_delete" on public.incomes
  for delete using (family_id = public.current_family_id());

-- fixed_expenses
drop policy if exists "fixed_expenses_select" on public.fixed_expenses;
create policy "fixed_expenses_select" on public.fixed_expenses
  for select using (family_id = public.current_family_id());

drop policy if exists "fixed_expenses_insert" on public.fixed_expenses;
create policy "fixed_expenses_insert" on public.fixed_expenses
  for insert with check (family_id = public.current_family_id() and created_by = auth.uid());

drop policy if exists "fixed_expenses_update" on public.fixed_expenses;
create policy "fixed_expenses_update" on public.fixed_expenses
  for update using (family_id = public.current_family_id());

drop policy if exists "fixed_expenses_delete" on public.fixed_expenses;
create policy "fixed_expenses_delete" on public.fixed_expenses
  for delete using (family_id = public.current_family_id());

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

grant select, insert, update, delete on public.accounts to authenticated;
grant select, insert, update, delete on public.incomes to authenticated;
grant select, insert, update, delete on public.fixed_expenses to authenticated;

-- ---------------------------------------------------------------------------
-- create_family ya no siembra categorías demo: cada familia empieza en blanco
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
