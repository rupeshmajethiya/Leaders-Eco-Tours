# Backend, admin panel and payments

This file extends the project. Where it conflicts with earlier rules in AGENTS.md or docs/ (no backend, no payments or prices, all content in `src/content/`, Netlify as the host), this file wins. All other rules stay, including: never invent facts or prices.

## Hosting decision (owner must settle before launch)
Vercel's Hobby plan is for non-commercial use only; a business site that takes payments does not qualify. Launch on Vercel Pro (about US$20 per developer seat per month), or deploy the same app to a free host that permits commercial use (Netlify or Cloudflare). Keep the code portable: no Vercel-only storage, database or auth.

## Stack
| Tool | Used for |
|---|---|
| Next.js + TypeScript + Tailwind | Public site, admin panel, server routes |
| Vercel | Hosting, previews, daily scheduled job |
| Supabase Postgres | Content, enquiries, bookings, payments, analytics events |
| Supabase Auth with Google | Admin sign-in |
| Supabase Storage | Photos and itinerary PDFs |
| Razorpay Standard Checkout | Payments. Test mode until launch |
| Cloudflare Turnstile | Spam protection on public forms |
| Resend | Email alert on new enquiry or paid booking |
| Zod | Validating every input |
| Recharts | Admin charts |
| Google Search Console | Which searches bring visitors |
| GitHub Actions | Tests and weekly encrypted database backup |

## Free-tier constraints to design around
- Supabase: 500 MB database, 1 GB files, 5 GB egress; project pauses after a week of inactivity; no automatic backups.
- Daily cron route (protected by `CRON_SECRET`) runs a real query and releases expired seat holds.
- Weekly backup: encrypt before storing; never commit it to the repo.

## Admin panel (`/admin`)
Sign in with Google. Access only if the verified email is in `admin_users`. Roles: `owner` (all, including admins and prices), `editor` (content and enquiries). Check the role on the server for every read and write, not only in the UI.

| Screen | Can do |
|---|---|
| Dashboard | Visits, top pages and destinations, WhatsApp and call taps, enquiries, bookings, revenue, by date range |
| Destinations | Create, edit, reorder, publish, photos, day-by-day itinerary |
| Programmes | Create, edit, reorder, publish |
| Departures | Dates, price, seats, age group, booking open or closed |
| Pages | New pages from blocks: heading, text, photo, gallery, itinerary, FAQ, call to action |
| Media | Upload, alt text, credit, consent confirmed, delete if unused |
| Enquiries | List, filter, status, notes, CSV export |
| Bookings | Payment status, participant list, export |
| Settings | Phone, WhatsApp, email, address, social links, safety points |

Every edit supports draft, preview and publish. Published changes appear without a redeploy (tag revalidation). Deleting asks for confirmation and is a soft delete. Keep an audit log. The panel must be easy for a non-technical owner on a phone: plain labels, no raw JSON or HTML.

## Data model (SQL migrations, Row Level Security on every table)
- `admin_users`, `site_settings`, `audit_log`
- `media` (path, alt, credit, width, height, consent_confirmed)
- `programmes`, `destinations` (slug, summary, state, region, cover, sort_order, status)
- `itineraries`, `itinerary_days` (day number, title, text, photo)
- `pages` (slug, title, SEO fields, blocks jsonb validated by Zod, status)
- `departures` (destination, programme, start, end, price_paise integer, capacity, booking_open)
- `bookings`, `participants`, `payments`, `webhook_events`
- `enquiries`, `analytics_events`

Migrate the current `src/content/` data with a seed script. Keep the `lib/content` function signatures so the public UI barely changes. New public routes: `/destinations/[slug]`, `/[pageSlug]` (block reserved slugs), `/book/[departureId]`.

## Photos
Resize and convert to WebP in the browser (longest side 2000 px, aim under 400 KB), strip location metadata, upload with a signed URL, serve through `next/image`. A photo showing identifiable children cannot be published until consent is confirmed.

Use the existing private Supabase Storage bucket for the first implementation. Its Free plan includes 1 GB of file storage and 5 GB of egress, so compress images before upload and monitor usage. Cloudflare R2 is a possible future move if egress or storage becomes the limiting factor: its Free allowance includes 10 GB-month of Standard storage and zero egress fees, but it requires separate bucket, upload-signing, and delivery configuration. Cloudinary is an option when managed image transformations are the priority, but its free-plan quotas are account/plan limits to verify before migration. Vercel Blob is simple to connect to Vercel but creates a platform dependency and its Hobby allowance is shared with other Vercel services; it is not the selected storage target.

## Payments
1. Visitor picks a departure and seats; server computes the amount from the database. Never trust an amount from the browser.
2. Server holds seats in one atomic transaction (15 minutes) and creates a Razorpay order.
3. Checkout opens. On return, the server verifies the signature.
4. The webhook is the source of truth: verify its signature on the raw body, ignore repeat event IDs, handle out-of-order events, then mark the booking paid.
5. Cover: failed payment, closed window, paid after hold expired (flag for refund), amount mismatch.
6. Refunds are done in the Razorpay dashboard at first; the webhook updates the booking.

Card and UPI details never touch our server. Keys live in environment variables only.

## Before Razorpay live mode (owner)
KYC documents and a bank account; live pages for terms, refunds and cancellations, privacy, and contact with a business address; real prices. Policy text must come from the owner: create the page templates, do not write the terms.

## Personal data
Collect the least possible. The payer is an adult. For participants: name and age only, unless the owner states a need for more; no health data without an explicit decision, consent wording and restricted access. Parental consent checkbox for under-18s. Set a retention period. Review against India's Digital Personal Data Protection Act before launch.

## Analytics
Own `analytics_events` table: page view, destination view, WhatsApp tap, call tap, enquiry sent, checkout started, payment done. No cookies, no IP addresses or personal data stored. Roll old events into daily totals to stay within 500 MB.

## Security
Service-role key server-only; rate limit and Turnstile on public POSTs; sanitise rich text; validate file type and size; security headers; `.env.example` with names only; tests proving a signed-out or non-allowlisted user cannot read or write admin data.
