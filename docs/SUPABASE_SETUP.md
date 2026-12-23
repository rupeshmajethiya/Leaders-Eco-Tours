# Supabase & Google OAuth Setup

Follow these steps once. **Never paste secret keys into chat or commit `.env.local`.**

## 1. Create the Supabase project
1. Sign in at https://supabase.com/dashboard and click **New project**.
2. Choose **South Asia (Mumbai) `ap-south-1`** (closest to Indian visitors) and pick a strong database password stored in your password manager.
3. Wait for provisioning, then open **Project Settings → API** and copy into a new local file `.env.local` (copied from `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = Publishable key (`sb_publishable_...`, replaces legacy `anon` key)
   - `SUPABASE_SERVICE_ROLE_KEY` = `service_role` / secret key *(server-only — never prefix with `NEXT_PUBLIC_`)*
4. Set `INITIAL_OWNER_EMAIL` in `.env.local` to the Gmail / Google email address that should have `owner` access to `/admin`.

## 2. Run database migrations & seed scripts
In **Supabase Dashboard → SQL Editor**, run each migration file in order:
1. [20261222000000_initial_schema.sql](../supabase/migrations/20261222000000_initial_schema.sql)
2. [20261222010000_booking_functions.sql](../supabase/migrations/20261222010000_booking_functions.sql)
3. [20261222020000_analytics_rollup.sql](../supabase/migrations/20261222020000_analytics_rollup.sql)
4. [20261223000000_camps_system.sql](../supabase/migrations/20261223000000_camps_system.sql) *(creates `camp_categories`, `camps`, `camp_category_links`, `slug_redirects`, `camp-pdfs` bucket, `site_settings.camp_settings`, and ensures `current_verified_email()` enforces a confirmed email from `auth.users`)*

Verify in **Table Editor** that every table shows **RLS enabled**.

From your terminal, run both idempotent seed scripts:
```sh
node --env-file=.env.local --experimental-strip-types scripts/seed.ts
node --env-file=.env.local --experimental-strip-types scripts/seed-camps.ts
```
Confirm:
- `admin_users` contains your `owner` email with `active = true`.
- `camp_categories` has **4** visible categories (`junior-camps`, `senior-camps`, `trekking-camps`, `special-camps`).
- `camps` has **3** clearly marked **DRAFT** placeholder camps (never live on the public site unless published), including one linked to both **Senior Camps** and **Trekking Camps**.

## 3. Configure Email/Password authentication in Supabase
Admin sign-in requires a **confirmed email + password** account in Supabase Auth AND an active row in `public.admin_users`. This is enforced both on the server (`evaluateAdminAccess`) and in Postgres RLS (`current_verified_email()` + `is_admin()`).

1. Open **Supabase Dashboard → Authentication → Sign In / Providers → Email**.
2. Keep **Email** enabled and keep **Confirm email** enabled.
3. Open **Authentication → Users → Add user** and create your admin account using the exact email seeded in `admin_users`. Tick **Auto Confirm User** (or click the confirmation email).
4. In **Authentication → URL Configuration**:
   - **Site URL**: your live production URL (e.g. `https://leaders-eco-tours.vercel.app`).
   - *(Optional later: when you switch to Google OAuth, enable the Google provider in Supabase Auth and add `/auth/callback` to Redirect URLs.)*

## 4. Verify allowlist protection manually
1. Visit `/admin` logged out → redirects to `/admin/login`.
2. Sign in with an email/password account that is **NOT** in `admin_users` (or unconfirmed) → refused with an error message.
3. Sign in with your confirmed, allowlisted email → opens `/admin` with **Camps**, **Categories**, and **Camp labels**.
4. In Supabase Table Editor / SQL Editor (logged out / publishable key), verify `camp-pdfs` bucket is private and draft camps return zero rows publicly.
