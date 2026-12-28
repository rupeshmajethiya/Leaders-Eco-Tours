-- Reconcile RLS recursion helpers, non-recursive public read policies,
-- least-privilege anon/authenticated GRANTs, and explicit service_role GRANTs.
-- NOT executed automatically; review and run in Supabase SQL Editor.

-- ---------------------------------------------------------------------------
-- 1. SECURITY DEFINER helper functions to break camps <-> camp_category_links recursion
-- ---------------------------------------------------------------------------
create or replace function public.camp_has_visible_category(p_camp_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.camp_category_links l
    join public.camp_categories c on c.id = l.category_id
    where l.camp_id = p_camp_id
      and c.visible = true
      and c.deleted_at is null
  );
$$;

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

-- ---------------------------------------------------------------------------
-- 2. Non-recursive public read policies for camps and camp_category_links
-- ---------------------------------------------------------------------------
drop policy if exists camps_public_read on public.camps;
create policy camps_public_read on public.camps
  for select using (
    status = 'published'
    and deleted_at is null
    and public.camp_has_visible_category(id)
  );

drop policy if exists camp_category_links_public_read on public.camp_category_links;
create policy camp_category_links_public_read on public.camp_category_links
  for select using (
    exists (
      select 1
      from public.camp_categories c
      where c.id = camp_category_links.category_id
        and c.visible = true
        and c.deleted_at is null
    )
    and public.is_published_camp(camp_category_links.camp_id)
  );

-- ---------------------------------------------------------------------------
-- 3. Least-privilege GRANTs for anon and authenticated (RLS enforces row access)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

-- Public-readable content tables (RLS restricts anon to published/visible rows)
grant select on table
  public.site_settings,
  public.media,
  public.camp_categories,
  public.camps,
  public.camp_category_links,
  public.slug_redirects,
  public.programmes,
  public.destinations,
  public.pages,
  public.departures
to anon, authenticated;

-- Admin-only read tables (RLS restricts to active admins / owners)
grant select on table
  public.admin_users,
  public.audit_log,
  public.enquiries,
  public.bookings
to authenticated;

-- Full write privileges for tables where RLS grants ALL to is_admin() / is_owner()
grant insert, update, delete on table
  public.site_settings,
  public.media,
  public.camp_categories,
  public.camps,
  public.camp_category_links,
  public.slug_redirects,
  public.programmes,
  public.destinations,
  public.pages,
  public.departures,
  public.bookings,
  public.admin_users
to authenticated;

-- Append-only audit_log (no UPDATE or DELETE)
grant insert on table public.audit_log to authenticated;

-- Admin updates only on enquiries (inserts go through rate-limited server API route)
grant update on table public.enquiries to authenticated;

-- Lock down helper function execution: revoke from PUBLIC, grant only to anon & authenticated
revoke execute on function
  public.camp_has_visible_category(uuid),
  public.is_published_camp(uuid),
  public.current_verified_email(),
  public.admin_role(),
  public.is_admin(),
  public.is_owner()
from public;

grant execute on function
  public.camp_has_visible_category(uuid),
  public.is_published_camp(uuid),
  public.current_verified_email(),
  public.admin_role(),
  public.is_admin(),
  public.is_owner()
to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Explicit service_role table privileges identified during test verification
-- ---------------------------------------------------------------------------
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.camp_categories to service_role;
grant select, insert, update on table public.camps to service_role;
grant select, insert, update, delete on table public.camp_category_links to service_role;
grant select, insert, delete on table public.slug_redirects to service_role;
grant insert on table public.audit_log to service_role;
grant select, insert, update on table public.media to service_role;
grant select on table
  public.departures,
  public.destinations
to service_role;
