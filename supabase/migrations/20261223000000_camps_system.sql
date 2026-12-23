-- Leaders Eco Tours — Admin-editable Camp System (many-to-many categories & camps)
-- Does NOT modify public.departures or delete public.programmes.

-- ---------------------------------------------------------------------------
-- 1. Harden current_verified_email(): enforce Google identity + verified email
--    directly from auth.users (never trusts arbitrary JWT claim spoofing).
-- ---------------------------------------------------------------------------
create or replace function public.current_verified_email()
returns text
language sql
stable
security definer
set search_path = public, auth
as $$
  select lower(u.email)
  from auth.users u
  where u.id = auth.uid()
    and u.email is not null
    and u.email_confirmed_at is not null
    and exists (
      select 1
      from auth.identities i
      where i.user_id = u.id
        and i.provider = 'google'
    )
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- 2. Camp Categories (visible + deleted_at ONLY, no draft/published status)
-- ---------------------------------------------------------------------------
create table if not exists public.camp_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null,
  intro text not null default '',
  card_media_id text references public.media (id) on delete set null,
  banner_media_id text references public.media (id) on delete set null,
  sort_order integer not null default 0,
  visible boolean not null default true,
  seo_title text not null default '',
  seo_description text not null default '',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists camp_categories_order_idx
  on public.camp_categories (sort_order, slug)
  where deleted_at is null;

-- ---------------------------------------------------------------------------
-- 3. Camps (single source of truth; price_paise integer nullable for future Razorpay)
-- ---------------------------------------------------------------------------
create table if not exists public.camps (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null,
  location text not null default '',
  short_summary text not null default '',
  overview text not null default '',
  duration text not null default '',
  dates text not null default '',
  age_group text not null default '',
  difficulty text not null default '',
  highlights jsonb not null default '[]'::jsonb,
  inclusions jsonb not null default '[]'::jsonb,
  exclusions jsonb not null default '[]'::jsonb,
  things_to_carry jsonb not null default '[]'::jsonb,
  price_paise integer check (price_paise is null or price_paise >= 0),
  price_note text not null default '',
  hero_media_id text references public.media (id) on delete set null,
  gallery_media_ids jsonb not null default '[]'::jsonb,
  itinerary_pdf_path text not null default '',
  itinerary_pdf_name text not null default '',
  canonical_category_id uuid references public.camp_categories (id) on delete set null,
  is_placeholder boolean not null default false,
  status public.content_status not null default 'draft',
  seo_title text not null default '',
  seo_description text not null default '',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists camps_status_idx
  on public.camps (status, slug)
  where deleted_at is null;

-- ---------------------------------------------------------------------------
-- 4. Many-to-many join with per-category camp sort_order
--    Deleting a category removes links ONLY — never deletes camps!
-- ---------------------------------------------------------------------------
create table if not exists public.camp_category_links (
  camp_id uuid not null references public.camps (id) on delete cascade,
  category_id uuid not null references public.camp_categories (id) on delete cascade,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (camp_id, category_id)
);

create index if not exists camp_cat_links_order_idx
  on public.camp_category_links (category_id, sort_order);

-- ---------------------------------------------------------------------------
-- 5. Slug redirects (category & camp renames never break old links)
-- ---------------------------------------------------------------------------
create table if not exists public.slug_redirects (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('category', 'camp')),
  old_slug text not null check (old_slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  new_slug text not null check (new_slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and new_slug <> old_slug),
  created_at timestamptz not null default now(),
  unique (entity_type, old_slug)
);

-- ---------------------------------------------------------------------------
-- 6. Editable camp UI settings column on public.site_settings
-- ---------------------------------------------------------------------------
alter table public.site_settings
  add column if not exists camp_settings jsonb not null default '{}'::jsonb;

-- Reserve "camps" slug in public.pages if the constraint exists
do $$
declare
  c_name text;
begin
  select conname into c_name
  from pg_constraint
  where conrelid = 'public.pages'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) like '%destinations%';
  if c_name is not null then
    execute format('alter table public.pages drop constraint %I', c_name);
    alter table public.pages add constraint pages_slug_check check (
      slug not in (
        'admin', 'api', 'auth', 'book', 'camps', 'destinations',
        'privacy', 'robots.txt', 'sitemap.xml', 'opengraph-image', 'icon'
      )
      and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    );
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 7. Strict Row Level Security on every new table
-- ---------------------------------------------------------------------------
alter table public.camp_categories enable row level security;
alter table public.camps enable row level security;
alter table public.camp_category_links enable row level security;
alter table public.slug_redirects enable row level security;

-- camp_categories: public reads only visible, non-deleted categories; admins manage
drop policy if exists camp_categories_public_read on public.camp_categories;
create policy camp_categories_public_read on public.camp_categories
  for select using (visible = true and deleted_at is null);

drop policy if exists camp_categories_admin_all on public.camp_categories;
create policy camp_categories_admin_all on public.camp_categories
  for all using (public.is_admin()) with check (public.is_admin());

-- camps: public reads only published, non-deleted camps inside >=1 visible category
drop policy if exists camps_public_read on public.camps;
create policy camps_public_read on public.camps
  for select using (
    status = 'published'
    and deleted_at is null
    and exists (
      select 1
      from public.camp_category_links l
      join public.camp_categories c on c.id = l.category_id
      where l.camp_id = camps.id
        and c.visible = true
        and c.deleted_at is null
    )
  );

drop policy if exists camps_admin_all on public.camps;
create policy camps_admin_all on public.camps
  for all using (public.is_admin()) with check (public.is_admin());

-- camp_category_links: public reads links for visible categories & published camps
drop policy if exists camp_category_links_public_read on public.camp_category_links;
create policy camp_category_links_public_read on public.camp_category_links
  for select using (
    exists (
      select 1 from public.camp_categories c
      where c.id = camp_category_links.category_id
        and c.visible = true and c.deleted_at is null
    )
    and exists (
      select 1 from public.camps cm
      where cm.id = camp_category_links.camp_id
        and cm.status = 'published' and cm.deleted_at is null
    )
  );

drop policy if exists camp_category_links_admin_all on public.camp_category_links;
create policy camp_category_links_admin_all on public.camp_category_links
  for all using (public.is_admin()) with check (public.is_admin());

-- slug_redirects: public read (needed for 308 redirects); admins manage
drop policy if exists slug_redirects_public_read on public.slug_redirects;
create policy slug_redirects_public_read on public.slug_redirects
  for select using (true);

drop policy if exists slug_redirects_admin_all on public.slug_redirects;
create policy slug_redirects_admin_all on public.slug_redirects
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 8. Private Storage bucket for itinerary PDFs (PDF only, max 10 MB)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('camp-pdfs', 'camp-pdfs', false, 10485760, array['application/pdf'])
on conflict (id) do update
  set file_size_limit = 10485760,
      allowed_mime_types = array['application/pdf'],
      public = false;

drop policy if exists camp_pdfs_admin_all on storage.objects;
create policy camp_pdfs_admin_all on storage.objects
  for all using (bucket_id = 'camp-pdfs' and public.is_admin())
  with check (bucket_id = 'camp-pdfs' and public.is_admin());
