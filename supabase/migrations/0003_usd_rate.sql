-- FamilApp · tasa de cambio USD → CUP
-- Aplicar con: node --env-file=.env.local scripts/apply-sql.mjs supabase/migrations/0003_usd_rate.sql

alter table public.families
  add column if not exists usd_rate numeric(12, 2) not null default 1;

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

  if p_rate is null or p_rate <= 0 then
    raise exception 'Tasa de cambio inválida';
  end if;

  update public.families set usd_rate = p_rate where id = v_family;
end;
$$;

grant execute on function public.set_usd_rate(numeric) to authenticated;
