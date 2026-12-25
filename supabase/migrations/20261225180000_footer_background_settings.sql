-- Leaders Eco Tours — Footer Background Settings
-- Stores the selected media ID and display controls in the existing site_settings row.

alter table public.site_settings
  add column if not exists footer_settings jsonb not null default '{}'::jsonb;
