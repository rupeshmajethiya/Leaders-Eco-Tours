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
4. [20261223000000_camps_system.sql](../supabase/migrations/20261223000000_camps_system.sql) *(creates `camp_categories`, `camps`, `camp_category_links`, `slug_redirects`, `camp-pdfs` bucket, `site_settings.camp_settings`, and hardens `current_verified_email()` to enforce Google sign-in)*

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

## 3. Configure Google Cloud OAuth & Supabase Auth
Admin sign-in requires **Google (Gmail) OAuth** + a verified email + an active row in `public.admin_users`. This is enforced both on the server (`evaluateAdminAccess`) and in Postgres RLS (`current_verified_email()` checks `auth.identities.provider = 'google'`).

1. In **Google Cloud Console → APIs & Services → OAuth consent screen**:
   - Configure the consent screen (app name, support email, developer contact email).
   - Add test users (or publish the app) so your admin Gmail accounts can sign in.
2. In **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**.
   - **Authorised redirect URI**: `https://<YOUR-SUPABASE-PROJECT-REF>.supabase.co/auth/v1/callback`
   - Copy the **Client ID** and **Client Secret**.
3. In **Supabase Dashboard → Authentication → Sign In / Providers → Google**:
   - Enable Google, paste the **Client ID** and **Client Secret**, and save.
4. In **Supabase Dashboard → Authentication → URL Configuration**:
   - **Site URL**: your live production URL (e.g. `https://leaders-eco-tours.vercel.app`).
   - **Redirect URLs**: add:
     - `http://localhost:3000/auth/callback`
     - `https://<your-production-domain>/auth/callback`

## 4. Verify allowlist protection manually
1. Visit `/admin` logged out → redirects to `/admin/login`.
2. Sign in with a Google account that is **NOT** in `admin_users` → refused with the "not on the admin allowlist" message.
3. Sign in with an allowlisted Gmail account → opens `/admin` with **Camps**, **Categories**, and **Camp labels**.
4. In Supabase Table Editor / SQL Editor (logged out / publishable key), verify `camp-pdfs` bucket is private and draft camps return zero rows publicly.
