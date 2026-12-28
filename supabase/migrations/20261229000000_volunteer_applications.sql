-- Volunteer applications table (completely separate from customer enquiries).
-- NOT executed automatically; review and run in Supabase SQL Editor after approval.

create table if not exists public.volunteer_applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  age integer not null check (age between 16 and 99),
  phone text not null check (char_length(trim(phone)) between 10 and 20),
  email text not null check (char_length(trim(email)) between 5 and 254),
  city text not null check (char_length(trim(city)) between 2 and 120),
  experience text not null default '' check (char_length(experience) <= 3000),
  areas_of_interest text[] not null default '{}' check (cardinality(areas_of_interest) >= 1),
  motivation text not null check (char_length(trim(motivation)) between 10 and 3000),

  -- Privacy consent applies to every applicant and is NEVER a substitute for guardian consent.
  privacy_consent boolean not null default false check (privacy_consent = true),
  privacy_consent_at timestamptz not null,
  privacy_consent_version text not null
    check (char_length(trim(privacy_consent_version)) between 1 and 40),

  -- Parental / guardian consent and contact details (mandatory for applicants aged 16-17, not applicable for 18+).
  guardian_consent boolean not null default false,
  guardian_consent_at timestamptz,
  guardian_consent_version text
    check (guardian_consent_version is null or char_length(trim(guardian_consent_version)) between 1 and 40),
  guardian_name text not null default '' check (char_length(guardian_name) <= 120),
  guardian_relationship text not null default '' check (char_length(guardian_relationship) <= 80),
  guardian_phone text not null default '' check (char_length(guardian_phone) <= 20),

  status text not null default 'new'
    check (status in ('new', 'reviewed', 'shortlisted', 'rejected')),
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint volunteer_guardian_required_under_18 check (
    age >= 18
    or (
      guardian_consent = true
      and guardian_consent_at is not null
      and guardian_consent_version is not null
      and char_length(trim(guardian_consent_version)) > 0
      and char_length(trim(guardian_name)) >= 2
      and char_length(trim(guardian_relationship)) >= 2
      and char_length(trim(guardian_phone)) >= 10
    )
  ),

  constraint volunteer_guardian_not_applicable_adult check (
    age < 18
    or (
      guardian_consent = false
      and guardian_consent_at is null
      and guardian_consent_version is null
    )
  )
);

create index if not exists idx_volunteer_applications_status_created
  on public.volunteer_applications (status, created_at desc);

alter table public.volunteer_applications enable row level security;

-- Least-privilege grants:
-- - anon has NO access to volunteer applications.
-- - service_role inserts and returns IDs strictly via server-side /api/volunteers.
-- - authenticated admins (verified email + active admin_users allowlist) can read & update status/notes.
revoke all on table public.volunteer_applications from anon;
revoke all on table public.volunteer_applications from authenticated;
revoke all on table public.volunteer_applications from service_role;

grant select, insert on table public.volunteer_applications to service_role;
grant select, update on table public.volunteer_applications to authenticated;

drop policy if exists volunteer_applications_admin_read on public.volunteer_applications;
create policy volunteer_applications_admin_read
  on public.volunteer_applications
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists volunteer_applications_admin_update on public.volunteer_applications;
create policy volunteer_applications_admin_update
  on public.volunteer_applications
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
