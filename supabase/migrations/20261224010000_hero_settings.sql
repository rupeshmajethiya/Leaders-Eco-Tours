-- Leaders Eco Tours — Homepage Hero Background Management
-- Adds hero_settings JSONB column to public.site_settings (singleton id = 1).
-- Inherits existing site_settings RLS: public read, owner write.

alter table public.site_settings
  add column if not exists hero_settings jsonb not null default '{}'::jsonb;
