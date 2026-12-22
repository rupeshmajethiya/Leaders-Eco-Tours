-- Leaders Eco Tours — Initial schema & strict Row Level Security (Stage 1)
-- Covers every table listed in BACKEND.md.
-- Default posture: DENY ALL unless explicitly permitted by a policy.

create extension if not exists pgcrypto;

-- Enums
do $$ begin
  create type public.content_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.admin_role as enum ('owner', 'editor');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.enquiry_status as enum ('new', 'contacted', 'closed', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.booking_status as enum ('held', 'pending_payment', 'paid', 'expired', 'failed', 'refund_review', 'refunded', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('created', 'authorized', 'captured', 'failed', 'refunded');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- 1. Admin allowlist & Audit log
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(btrim(email)) and position('@' in email) > 1),
  role public.admin_role not null default 'editor',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_email text not null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_created_at_idx on public.audit_log (created_at desc);

-- ---------------------------------------------------------------------------
-- 2. Helper functions for RLS (SECURITY DEFINER, locked search_path)
-- ---------------------------------------------------------------------------
create or replace function public.current_verified_email()
returns text
language sql
stable
security definer
set search_path = public, auth
as $$
  select case
    when auth.uid() is null then null
    when exists (
      select 1
      from auth.users u
      where u.id = auth.uid()
        and u.email is not null
        and u.email_confirmed_at is not null
    ) then lower(auth.jwt() ->> 'email')
    else null
  end;
$$;

create or replace function public.admin_role()
returns public.admin_role
language sql
stable
security definer
set search_path = public
as $$
  select au.role
  from public.admin_users au
  where au.active = true
    and au.email = public.current_verified_email()
  limit 1;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.admin_role() is not null;
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.admin_role() = 'owner'::public.admin_role;
$$;

-- ---------------------------------------------------------------------------
-- 3. Site settings (singleton row id = 1)
-- ---------------------------------------------------------------------------
create table if not exists public.site_settings (
  id integer primary key check (id = 1),
  name text not null,
  tagline text not null,
  hero_line text not null default '',
  phone text not null,
  phone_href text not null,
  whatsapp text not null,
  email text not null default '',
  address text not null default '',
  social_links jsonb not null default '{}'::jsonb,
  safety_points jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 4. Media library (children require consent_confirmed = true to publish)
-- ---------------------------------------------------------------------------
create table if not exists public.media (
  id text primary key,
  path text not null,
  alt text not null,
  credit text not null default '',
  author text not null default '',
  license text not null default '',
  license_url text not null default '',
  source_url text not null default '',
  illustrative boolean not null default false,
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  consent_confirmed boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 5. Programmes, Destinations & Normalised Itineraries
-- ---------------------------------------------------------------------------
create table if not exists public.programmes (
  id text primary key,
  slug text not null unique,
  name text not null,
  description text not null default '',
  cover_media_id text references public.media (id) on delete set null,
  sort_order integer not null default 0,
  status public.content_status not null default 'draft',
  draft boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists programmes_order_idx on public.programmes (sort_order, slug) where deleted_at is null;

create table if not exists public.destinations (
  id text primary key,
  slug text not null unique,
  name text not null,
  state text not null,
  region text not null,
  summary text not null default '',
  duration text not null default '',
  best_season text not null default '',
  highlights jsonb not null default '[]'::jsonb,
  inclusions jsonb not null default '[]'::jsonb,
  exclusions jsonb not null default '[]'::jsonb,
  programme_ids jsonb not null default '[]'::jsonb,
  seo_title text not null default '',
  seo_description text not null default '',
  cover_media_id text references public.media (id) on delete set null,
  sort_order integer not null default 0,
  status public.content_status not null default 'draft',
  draft boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists destinations_order_idx on public.destinations (sort_order, slug) where deleted_at is null;

create table if not exists public.itineraries (
  id uuid primary key default gen_random_uuid(),
  destination_id text not null references public.destinations (id) on delete cascade,
  title text not null,
  status public.content_status not null default 'draft',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists itineraries_dest_idx on public.itineraries (destination_id) where deleted_at is null;

create table if not exists public.itinerary_days (
  id uuid primary key default gen_random_uuid(),
  itinerary_id uuid not null references public.itineraries (id) on delete cascade,
  day_number integer not null check (day_number > 0),
  title text not null,
  summary text not null default '',
  activities jsonb not null default '[]'::jsonb,
  photo_media_id text references public.media (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (itinerary_id, day_number)
);

-- ---------------------------------------------------------------------------
-- 6. Block-based Pages (with reserved slug protection)
-- ---------------------------------------------------------------------------
create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (
    slug not in (
      'admin', 'api', 'auth', 'book', 'destinations',
      'privacy', 'robots.txt', 'sitemap.xml', 'opengraph-image', 'icon'
    )
    and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
  ),
  title text not null,
  seo_title text not null default '',
  seo_description text not null default '',
  blocks jsonb not null default '[]'::jsonb,
  status public.content_status not null default 'draft',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 7. Departures, Bookings, Participants, Payments, Webhooks
-- ---------------------------------------------------------------------------
create table if not exists public.departures (
  id uuid primary key default gen_random_uuid(),
  destination_id text not null references public.destinations (id) on delete restrict,
  programme_id text references public.programmes (id) on delete set null,
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  price_paise integer not null check (price_paise >= 0),
  capacity integer not null check (capacity > 0),
  seats_held integer not null default 0 check (seats_held >= 0),
  seats_booked integer not null default 0 check (seats_booked >= 0),
  age_group text not null default '',
  booking_open boolean not null default false,
  status public.content_status not null default 'draft',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (seats_held + seats_booked <= capacity)
);

create index if not exists departures_open_idx on public.departures (start_date) where booking_open = true and deleted_at is null;

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  departure_id uuid not null references public.departures (id) on delete restrict,
  payer_name text not null,
  payer_phone text not null,
  payer_email text not null default '',
  seat_count integer not null check (seat_count > 0),
  amount_paise integer not null check (amount_paise >= 0),
  status public.booking_status not null default 'held',
  hold_expires_at timestamptz,
  parental_consent boolean not null default false,
  razorpay_order_id text unique,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bookings_hold_idx on public.bookings (hold_expires_at) where status = 'held';

-- Minimal participant data per BACKEND.md (name & age only)
create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  name text not null,
  age integer not null check (age >= 1 and age <= 120),
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete restrict,
  razorpay_order_id text not null,
  razorpay_payment_id text unique,
  amount_paise integer not null check (amount_paise >= 0),
  currency text not null default 'INR',
  status public.payment_status not null default 'created',
  raw_status text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  event_id text not null unique,
  event_type text not null,
  payload jsonb not null,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 8. Enquiries & Privacy-safe Analytics (no cookies, no IP, no PII)
-- ---------------------------------------------------------------------------
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  enquirer_type text not null,
  age_group text not null,
  programme_id text,
  destination_id text,
  preferred_month text,
  group_size integer check (group_size is null or (group_size >= 1 and group_size <= 1000)),
  message text not null default '',
  consent boolean not null check (consent = true),
  status public.enquiry_status not null default 'new',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists enquiries_created_idx on public.enquiries (created_at desc);

create table if not exists public.analytics_events (
  id bigserial primary key,
  event_type text not null check (
    event_type in (
      'page_view', 'destination_view', 'whatsapp_tap',
      'call_tap', 'enquiry_sent', 'checkout_started', 'payment_done'
    )
  ),
  path text not null default '',
  destination_slug text,
  created_at timestamptz not null default now()
);

create index if not exists analytics_created_idx on public.analytics_events (created_at desc);

-- ---------------------------------------------------------------------------
-- 9. ENABLE & FORCE ROW LEVEL SECURITY ON EVERY TABLE
-- ---------------------------------------------------------------------------
alter table public.admin_users enable row level security;
alter table public.audit_log enable row level security;
alter table public.site_settings enable row level security;
alter table public.media enable row level security;
alter table public.programmes enable row level security;
alter table public.destinations enable row level security;
alter table public.itineraries enable row level security;
alter table public.itinerary_days enable row level security;
alter table public.pages enable row level security;
alter table public.departures enable row level security;
alter table public.bookings enable row level security;
alter table public.participants enable row level security;
alter table public.payments enable row level security;
alter table public.webhook_events enable row level security;
alter table public.enquiries enable row level security;
alter table public.analytics_events enable row level security;

-- admin_users: owners can read/manage; active admins can read only their own row
drop policy if exists admin_users_self_read on public.admin_users;
create policy admin_users_self_read on public.admin_users
  for select using (active = true and email = public.current_verified_email());

drop policy if exists admin_users_owner_all on public.admin_users;
create policy admin_users_owner_all on public.admin_users
  for all using (public.is_owner()) with check (public.is_owner());

-- audit_log: owners read, admins append only (immutable)
drop policy if exists audit_log_owner_read on public.audit_log;
create policy audit_log_owner_read on public.audit_log
  for select using (public.is_owner());

drop policy if exists audit_log_admin_insert on public.audit_log;
create policy audit_log_admin_insert on public.audit_log
  for insert with check (public.is_admin());

-- site_settings: public read, owner write
drop policy if exists site_settings_public_read on public.site_settings;
create policy site_settings_public_read on public.site_settings
  for select using (true);

drop policy if exists site_settings_owner_write on public.site_settings;
create policy site_settings_owner_write on public.site_settings
  for all using (public.is_owner()) with check (public.is_owner());

-- media: public reads consented non-deleted; admins manage
drop policy if exists media_public_read on public.media;
create policy media_public_read on public.media
  for select using (deleted_at is null and consent_confirmed = true);

drop policy if exists media_admin_all on public.media;
create policy media_admin_all on public.media
  for all using (public.is_admin()) with check (public.is_admin());

-- programmes: public reads published; admins manage
drop policy if exists programmes_public_read on public.programmes;
create policy programmes_public_read on public.programmes
  for select using (status = 'published' and deleted_at is null);

drop policy if exists programmes_admin_all on public.programmes;
create policy programmes_admin_all on public.programmes
  for all using (public.is_admin()) with check (public.is_admin());

-- destinations: public reads published; admins manage
drop policy if exists destinations_public_read on public.destinations;
create policy destinations_public_read on public.destinations
  for select using (status = 'published' and deleted_at is null);

drop policy if exists destinations_admin_all on public.destinations;
create policy destinations_admin_all on public.destinations
  for all using (public.is_admin()) with check (public.is_admin());

-- itineraries: public reads published; admins manage
drop policy if exists itineraries_public_read on public.itineraries;
create policy itineraries_public_read on public.itineraries
  for select using (status = 'published' and deleted_at is null);

drop policy if exists itineraries_admin_all on public.itineraries;
create policy itineraries_admin_all on public.itineraries
  for all using (public.is_admin()) with check (public.is_admin());

-- itinerary_days: public reads days of published itineraries; admins manage
drop policy if exists itinerary_days_public_read on public.itinerary_days;
create policy itinerary_days_public_read on public.itinerary_days
  for select using (
    exists (
      select 1 from public.itineraries it
      where it.id = itinerary_days.itinerary_id
        and it.status = 'published'
        and it.deleted_at is null
    )
  );

drop policy if exists itinerary_days_admin_all on public.itinerary_days;
create policy itinerary_days_admin_all on public.itinerary_days
  for all using (public.is_admin()) with check (public.is_admin());

-- pages: public reads published; admins manage
drop policy if exists pages_public_read on public.pages;
create policy pages_public_read on public.pages
  for select using (status = 'published' and deleted_at is null);

drop policy if exists pages_admin_all on public.pages;
create policy pages_admin_all on public.pages
  for all using (public.is_admin()) with check (public.is_admin());

-- departures: public reads open published; owner manages prices/seats; editors read only
drop policy if exists departures_public_read on public.departures;
create policy departures_public_read on public.departures
  for select using (status = 'published' and booking_open = true and deleted_at is null);

drop policy if exists departures_admin_read on public.departures;
create policy departures_admin_read on public.departures
  for select using (public.is_admin());

drop policy if exists departures_owner_write on public.departures;
create policy departures_owner_write on public.departures
  for all using (public.is_owner()) with check (public.is_owner());

-- bookings, participants, payments: owner only (server routes use service role)
drop policy if exists bookings_owner_all on public.bookings;
create policy bookings_owner_all on public.bookings
  for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists participants_owner_all on public.participants;
create policy participants_owner_all on public.participants
  for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists payments_owner_all on public.payments;
create policy payments_owner_all on public.payments
  for all using (public.is_owner()) with check (public.is_owner());

-- webhook_events: service-role only (no client/admin policies at all)

-- enquiries: admins read/update (inserts go through rate-limited server API route)
drop policy if exists enquiries_admin_read on public.enquiries;
create policy enquiries_admin_read on public.enquiries
  for select using (public.is_admin());

drop policy if exists enquiries_admin_update on public.enquiries;
create policy enquiries_admin_update on public.enquiries
  for update using (public.is_admin()) with check (public.is_admin());

-- analytics_events: admins read only (inserts go through server route)
drop policy if exists analytics_admin_read on public.analytics_events;
create policy analytics_admin_read on public.analytics_events
  for select using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 10. Private Storage bucket for uploaded camp media
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('camp-media', 'camp-media', false)
on conflict (id) do nothing;

drop policy if exists camp_media_admin_all on storage.objects;
create policy camp_media_admin_all on storage.objects
  for all using (bucket_id = 'camp-media' and public.is_admin())
  with check (bucket_id = 'camp-media' and public.is_admin());
