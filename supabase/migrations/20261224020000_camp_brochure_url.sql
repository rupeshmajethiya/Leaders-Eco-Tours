-- Leaders Eco Tours — Google Drive Brochure Link per camp
-- Adds brochure_drive_url column to public.camps (optional; empty hides the button).

alter table public.camps
  add column if not exists brochure_drive_url text not null default '';
