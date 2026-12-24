-- Leaders Eco Tours — Editable "Why Choose Leaders Eco Tours?" section
-- Adds why_choose_settings JSONB column to public.site_settings (singleton id = 1).
-- Inherits existing site_settings RLS: public read, owner write.

alter table public.site_settings
  add column if not exists why_choose_settings jsonb not null default '{}'::jsonb;
