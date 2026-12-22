# Supabase Auth setup (Stage 1)

Follow these steps once. **Never paste secret keys into chat or commit `.env.local`.**

## 1. Create the Supabase project
1. Sign in at https://supabase.com/dashboard and click **New project**.
2. Choose **South Asia (Mumbai) `ap-south-1`** (closest to Indian visitors) and pick a strong database password stored in your password manager.
3. Wait for provisioning, then open **Project Settings → API** and copy into a new local file `.env.local` (copied from `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = Publishable key (`sb_publishable_...`, replaces legacy `anon` key)
   - `SUPABASE_SERVICE_ROLE_KEY` = `service_role` / secret key *(server-only — never prefix with `NEXT_PUBLIC_`)*
4. Set `INITIAL_OWNER_EMAIL` in `.env.local` to the verified email address that should have `owner` access to `/admin`.

## 2. Run the database migration & seed
In **Supabase Dashboard → SQL Editor**:
1. Open [20261222000000_initial_schema.sql](../supabase/migrations/20261222000000_initial_schema.sql), paste its entire contents into a new query, and click **Run**.
   *(Alternatively, if using the Supabase CLI: `supabase db push`.)*
2. Verify in **Table Editor** that every table shows the **RLS enabled** badge.
3. From your terminal, run the idempotent seed script:
   ```sh
   node --env-file=.env.local --experimental-strip-types scripts/seed.ts
   ```
4. Confirm:
   - `admin_users` contains your `owner` email with `active = true`.
   - `destinations` has **7** rows (`manali` through `pawankhind`).
   - `programmes` has **5** rows, `site_settings` has **1** row, `media` has **14** rows.

## 3. Configure Supabase email/password authentication
1. Open **Supabase Dashboard → Authentication → Sign In / Providers → Email**.
2. Enable email/password sign-in and keep **Confirm email** enabled. Admin access requires a verified email address.
3. Disable the Google provider if it was enabled; the website no longer uses Google OAuth.
4. Open **Authentication → Users** and create the owner account using the exact email seeded in `admin_users`. Confirm the email in Supabase, set a strong, unique password, and store it in a password manager. Do not put it in `.env.local` or source control.
5. To add another admin, first seed its address into `admin_users` with the intended role, then create/confirm its Supabase Auth user. Both the verified Auth email and active allowlist row are required.

## 4. Configure Supabase Auth URLs
In **Supabase → Authentication → URL Configuration**:
- **Site URL**: `https://leaders-eco-tours.vercel.app` (or your current production domain).
- **Redirect URLs**: add `http://localhost:3000/` only if using local development. Password sign-in does not use an OAuth callback.

## 5. Verify manually
1. Run `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`.
2. Start locally (`npm run dev`), visit `/admin`: you should redirect to `/admin/login`.
3. Sign in with a password account whose email is unverified: Supabase should reject sign-in.
4. Sign in with a verified but **unlisted** email: the account should be signed out and shown the "not authorised" message.
5. Sign in with the verified, active, allowlisted `owner` account: you should see the admin shell with your email, `owner` badge, and navigation.
6. In Supabase Table Editor / SQL Editor (using the publishable key or logged out), verify reads on `enquiries`, `bookings`, `participants`, `payments`, `audit_log`, `admin_users`, and `webhook_events` return zero rows / permission denied.
