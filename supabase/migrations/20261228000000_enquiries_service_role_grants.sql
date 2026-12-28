-- Allow server-side /api/enquiries route (service_role) to insert and return enquiry IDs.
-- NOT executed automatically; review and run in Supabase SQL Editor.

grant select, insert on table public.enquiries to service_role;
