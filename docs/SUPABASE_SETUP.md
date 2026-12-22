# Supabase & Google Cloud OAuth setup (Stage 1)

Follow these steps once. **Never paste secret keys into chat or commit `.env.local`.**

## 1. Create the Supabase project
1. Sign in at https://supabase.com/dashboard and click **New project**.
2. Choose **South Asia (Mumbai) `ap-south-1`** (closest to Indian visitors) and pick a strong database password stored in your password manager.
3. Wait for provisioning, then open **Project Settings → API** and copy into a new local file `.env.local` (copied from `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = Publishable key (`sb_publishable_...`, replaces legacy `anon` key)
   - `SUPABASE_SERVICE_ROLE_KEY` = `service_role` / secret key *(server-only — never prefix with `NEXT_PUBLIC_`)*
4. Set `INITIAL_OWNER_EMAIL` in `.env.local` to the Google email address that should have `owner` access to `/admin`.

## 2. Run the database migration & seed
In **Supabase Dashboard → SQL Editor**:
1. Open [20261222000000_initial_schema.sql](file:///d:/STUDY/PROJECTS/Kaka%20website/supabase/migrations/20261222000000_initial_schema.sql), paste its entire contents into a new query, and click **Run**.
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

## 3. Set up Google Cloud OAuth
1. Open https://console.cloud.google.com/ and create or select a project (e.g. `leaders-eco-tours`).
2. Go to **APIs & Services → OAuth consent screen**:
   - Choose **External**, fill App name (`Leaders Eco Tours`), user support email, and developer email.
   - Add scopes: `openid`, `email`, `profile`.
   - While in *Testing* mode, add your admin Google email(s) under **Test users** (publish later when ready).
3. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**.
   - **Authorised JavaScript origins**:
     - `http://localhost:3000`
     - `https://<your-production-domain>` (add once live)
   - **Authorised redirect URIs**:
     - Copy the exact **Callback URL** from **Supabase → Authentication → Providers → Google** (format: `https://<project-ref>.supabase.co/auth/v1/callback`).
4. Copy the generated **Client ID** and **Client Secret** directly into **Supabase → Authentication → Providers → Google**, toggle **Enable Sign in with Google**, and click **Save**.

## 4. Configure Supabase Auth URLs
In **Supabase → Authentication → URL Configuration**:
- **Site URL**: `http://localhost:3000` (update to production domain at launch).
- **Redirect URLs**: add:
  - `http://localhost:3000/auth/callback`
  - `https://<your-production-domain>/auth/callback`

## 5. Verify manually
1. Run `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`.
2. Start locally (`npm run dev`), visit `/admin`: you should redirect to `/admin/login`.
3. Sign in with an **unlisted** Google account: you should be signed out and shown the "not authorised" message.
4. Sign in with your **allowlisted `owner`** Google account: you should see the empty `/admin` shell with your email, `owner` badge, and navigation for all 9 planned screens.
5. In Supabase Table Editor / SQL Editor (using the publishable key or logged out), verify reads on `enquiries`, `bookings`, `participants`, `payments`, `audit_log`, `admin_users`, and `webhook_events` return zero rows / permission denied.
