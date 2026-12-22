-- Leaders Eco Tours — Stage 5 Analytics daily rollups (stays well under 500 MB free tier)

create table if not exists public.analytics_daily (
  day date not null,
  event_type text not null,
  path text not null default '',
  destination_slug text not null default '',
  total integer not null default 0 check (total >= 0),
  primary key (day, event_type, path, destination_slug)
);

alter table public.analytics_daily enable row level security;

drop policy if exists analytics_daily_admin_read on public.analytics_daily;
create policy analytics_daily_admin_read on public.analytics_daily
  for select using (public.is_admin());

-- Roll up raw events older than p_keep_days into analytics_daily and purge raw rows.
create or replace function public.rollup_analytics_events(p_keep_days integer default 30)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cutoff timestamptz := now() - make_interval(days => greatest(7, p_keep_days));
  v_purged integer := 0;
begin
  insert into public.analytics_daily (day, event_type, path, destination_slug, total)
  select
    (created_at at time zone 'Asia/Kolkata')::date,
    event_type,
    coalesce(path, ''),
    coalesce(destination_slug, ''),
    count(*)::integer
  from public.analytics_events
  where created_at < v_cutoff
  group by 1, 2, 3, 4
  on conflict (day, event_type, path, destination_slug)
  do update set total = public.analytics_daily.total + excluded.total;

  with deleted as (
    delete from public.analytics_events
    where created_at < v_cutoff
    returning 1
  )
  select count(*)::integer into v_purged from deleted;

  return v_purged;
end;
$$;

revoke all on function public.rollup_analytics_events(integer) from public, anon, authenticated;
grant execute on function public.rollup_analytics_events(integer) to service_role;
