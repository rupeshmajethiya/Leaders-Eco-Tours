# Backend build prompts
Put `BACKEND.md` in the project's `docs/` folder and commit. Send one prompt per new session.

**0. Plan**
> Read AGENTS.md, every file in docs/ (docs/BACKEND.md wins where they conflict) and the current code. Do not edit yet. Report what will change, any risks or contradictions, what you need from me (accounts, keys, owner decisions), and your plan for stage 1. Then update AGENTS.md so it no longer contradicts BACKEND.md.

**1. Database and sign-in**
> Set up Supabase: migrations, Row Level Security, seed from src/content, email/password sign-in with verified-email and admin-allowlist checks, and an empty /admin shell. Give me step-by-step setup for Supabase Auth email/password. Include tests for blocked access. Do not ask me to paste secrets into chat. Stop when tests and build pass.

**2. Content management**
> Build admin screens for destinations, itineraries, programmes, media and settings, with draft, preview and publish. Switch the public site to the database without changing its look. Add /destinations/[slug]. Stop for my review.

**3. Page builder and enquiries**
> Build the block-based page editor, the enquiry API with Turnstile and rate limiting, the enquiry inbox and email alerts. Stop for my review.

**4. Payments (Razorpay test mode only)**
> Build departures, booking, checkout and webhook exactly as in docs/BACKEND.md. Write tests for tampered amounts, bad signatures, repeated webhooks, two people taking the last seat, and late payment. Report what you could not test.

**5. Analytics**
> Build event tracking and the admin dashboard.

**6. Launch check**
> Audit security and Row Level Security, test on a phone width, add backup and cron workflows, and write a plain-language admin guide for the owner. List everything still blocking live payments.

## Models (Codex)
Sol at medium for stages 0-3, 5 and 6. Astra for stage 4 and for the security audit in stage 6. Luna for small fixes.
