-- FamilApp · calendario familiar
-- Aplicar con: node --env-file=.env.local scripts/apply-sql.mjs supabase/migrations/0004_calendar.sql

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  event_date date not null,
  event_time time not null,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists calendar_events_family_id_idx on public.calendar_events (family_id);
create index if not exists calendar_events_event_date_idx on public.calendar_events (event_date);

alter table public.calendar_events enable row level security;

drop policy if exists "calendar_events_select" on public.calendar_events;
create policy "calendar_events_select" on public.calendar_events
  for select using (family_id = public.current_family_id());

drop policy if exists "calendar_events_insert" on public.calendar_events;
create policy "calendar_events_insert" on public.calendar_events
  for insert with check (family_id = public.current_family_id() and created_by = auth.uid());

drop policy if exists "calendar_events_update" on public.calendar_events;
create policy "calendar_events_update" on public.calendar_events
  for update using (family_id = public.current_family_id());

drop policy if exists "calendar_events_delete" on public.calendar_events;
create policy "calendar_events_delete" on public.calendar_events
  for delete using (family_id = public.current_family_id());

grant select, insert, update, delete on public.calendar_events to authenticated;
