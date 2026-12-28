-- Helper: check whether a linked camp is published and not deleted.
create or replace function public.is_published_camp(p_camp_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.camps cm
    where cm.id = p_camp_id
      and cm.status = 'published'
      and cm.deleted_at is null
  );
$$;
-- Link public.departures to public.camps while preserving legacy destinations/programmes columns.
-- NOT executed automatically; review and run in Supabase SQL Editor.

alter table public.departures
  add column if not exists camp_id uuid references public.camps (id) on delete restrict;

alter table public.departures
  alter column destination_id drop not null;

do $$ begin
  alter table public.departures
    add constraint departures_parent_check
    check (camp_id is not null or destination_id is not null);
exception when duplicate_object then null; end $$;

create index if not exists departures_camp_idx
  on public.departures (camp_id, start_date)
  where deleted_at is null;
