-- Leaders Eco Tours — Integrated Camp Photo Gallery metadata
-- Adds optional per-photo captions (gallery_captions) and cover selection (gallery_cover_media_id)
-- on public.camps. Keeps brochure_drive_url intact as backup information.

alter table public.camps
  add column if not exists gallery_captions jsonb not null default '{}'::jsonb;

alter table public.camps
  add column if not exists gallery_cover_media_id text references public.media (id) on delete set null;
