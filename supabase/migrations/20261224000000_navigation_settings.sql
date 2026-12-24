-- Leaders Eco Tours — Editable Website Navigation Labels
-- Adds navigation_labels JSONB column to public.site_settings (singleton id = 1).
-- Inherits existing site_settings RLS: public read, owner write.

alter table public.site_settings
  add column if not exists navigation_labels jsonb not null default '{}'::jsonb;
