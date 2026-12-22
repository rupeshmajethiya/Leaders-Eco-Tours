# Stage 6 — Live Payments Blockers & Manual Verification Checklist

## Still blocking Razorpay LIVE mode (must be completed by the owner)
- [ ] **Hosting decision:** Do **not** launch commercial payments on Vercel Hobby. Choose Vercel Pro, Netlify, or Cloudflare.
- [ ] **GitHub repository & secrets:** Run `git init`, push to a private GitHub repo, and configure secrets (`SITE_URL`, `CRON_SECRET`, `SUPABASE_DB_URL`, `BACKUP_ENCRYPTION_KEY`).
- [ ] **Razorpay KYC & bank account:** Complete business verification and link the settlement bank account before switching off `rzp_test_`.
- [ ] **Owner-written legal/policy pages (do not invent):** Publish real pages via `/admin/pages` for:
  - Terms & Conditions
  - Refund & Cancellation Policy
  - Updated Privacy Policy (reviewed against India's Digital Personal Data Protection Act, including retention period & minimal participant data)
  - Contact details with real business address & email (via `/admin/settings`)
- [ ] **Real contact & camp data:** Replace temporary phone/WhatsApp number, approve remaining `DRAFT` copy from `docs/LAUNCH_REVIEW.md`, enter real itineraries, real camp dates, and real prices (`departures`).
- [ ] **Live service keys:** Switch `TURNSTILE_SITE_KEY`/`SECRET_KEY` (Cloudflare), verify sender domain in Resend (`RESEND_API_KEY`), enable `NEXT_PUBLIC_ENQUIRY_MODE=api` if using server enquiry intake, and set live Razorpay keys + webhook URL pointing to `https://<domain>/api/webhooks/razorpay`.
- [ ] **Child photo consent:** Confirm written parental consent before checking **Consent confirmed** for any photo showing identifiable children.
- [ ] **Google Search Console:** Verify the production domain and submit `/sitemap.xml`.

## Manual security & RLS audit checklist
- [ ] Signed-out request to `/admin`, `/admin/destinations`, `/admin/pages`, `/admin/enquiries`, `/admin/departures`, `/admin/bookings`, `/admin/settings`, `/admin/dashboard` redirects to `/admin/login`.
- [ ] Signed-out/non-allowlisted calls to `/api/admin/media/upload-url`, `/api/admin/enquiries/export`, and `/api/admin/bookings/export` return `401` or `403`.
- [ ] Unverified or non-allowlisted Google account is signed out on `/auth/callback` with error message.
- [ ] `editor` account cannot open `/admin/settings`, `/admin/departures`, `/admin/bookings`, or see Revenue/Paid bookings on `/admin/dashboard`.
- [ ] Using Supabase publishable key (`sb_publishable_...`) directly: reading `admin_users`, `audit_log`, `enquiries`, `bookings`, `participants`, `payments`, `webhook_events`, `analytics_events`, and `analytics_daily` returns `0` rows or permission denied.
- [ ] Calling `/api/cron/daily` without valid `Authorization: Bearer <CRON_SECRET>` returns `401`.
- [ ] Tampering with `amountPaise` in a `POST /api/bookings/create-order` body does not affect the Razorpay order amount.
- [ ] Sending a webhook with an invalid `x-razorpay-signature` returns `400`.
- [ ] Replaying the exact same signed webhook returns `200 { ok: true, duplicate: true }` without double-booking or duplicate payment rows.
- [ ] Late payment after 15-minute hold expiry or mismatched webhook amount sets booking status to `refund_review` (never oversells).
- [ ] Two simultaneous requests for the last seat result in strictly one `201` and one `409 insufficient_seats`.
- [ ] Unconsented media (`consent_confirmed = false`) does not appear on the public site.
- [ ] Custom page with reserved slug (`admin`, `api`, `destinations`, `book`, `privacy`) is rejected by both Zod validation and Postgres `CHECK` constraint.
- [ ] Enquiry CSV export prefixes formula characters (`=`, `+`, `-`, `@`) with `'`.
- [ ] Confirm response headers include `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Strict-Transport-Security`.
- [ ] Trigger **Weekly Encrypted Database Backup** manually in GitHub Actions, download the artifact, and verify it decrypts cleanly with `BACKUP_ENCRYPTION_KEY`.
- [ ] Confirm `.env.local` and backup files are never committed to Git.

## Phone-width verification checklist (`360px` & `390px`)
- [ ] Public home page: zero horizontal scroll, Hero readable, ridge overlap clean, fixed Call/WhatsApp bar never covers form buttons/fields.
- [ ] `/destinations`: region filter chips wrap cleanly, carousel swipe/drag and arrows work smoothly, active card CTA is easy to tap (`>=44px`).
- [ ] `/destinations/[slug]`: breadcrumb wraps neatly, itinerary empty card & day timeline read comfortably, Call/WhatsApp buttons full-width or well-spaced.
- [ ] `/book/[departureId]`: payer form, participant inputs, minor consent checkbox, and Razorpay checkout modal open and close cleanly on mobile.
- [ ] `/admin/login`: card fits inside `360px` with Google button >=48px tall.
- [ ] `/admin`, `/admin/destinations/[id]`, `/admin/programmes`, `/admin/pages/[id]`, `/admin/media`, `/admin/enquiries`, `/admin/departures`, `/admin/bookings`, `/admin/settings`, `/admin/dashboard`: horizontal subnav scrolls smoothly without overflowing the page, form grids stack to 1 column, Recharts graphs fit cleanly inside `360px`.
