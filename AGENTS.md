# Leaders Eco Tours: agent instructions

Website for Leaders Eco Tours, an Indian organiser of camps, educational trips and nature programmes with more than 20 years of experience. Audience: parents and schools first, then college students. Most visitors will be on a phone.

**Direction:** Polished, distinctive public frontend backed by Supabase (Postgres, Google Auth for `/admin`, Storage), enquiry intake, Razorpay Standard Checkout, analytics, and automated backups as specified in `BACKEND.md`. Where older docs conflict with `BACKEND.md`, `BACKEND.md` wins.

## Read before working
- `BACKEND.md` (project root; canonical spec for backend, `/admin`, payments, security and hosting)
- `BACKEND_PROMPTS.md` (staged implementation prompts 0–6)
- `docs/PRODUCT.md`: scope, audience, pages, confirmed and open decisions
- `docs/CONTENT.md`: approved and draft copy (initial source of facts)
- `docs/DESIGN.md`: colours, type, layout, motion, how to use `references/`
- `docs/BACKEND_READY.md`: enquiry contract and baseline architecture
- `docs/DESTINATION_CMS.md`: destination page fields and future CMS notes
- `docs/TASKS.md`: frontend build phases and acceptance checks

## Stack
- Next.js (latest patched 16.x, App Router), TypeScript strict, Tailwind CSS
- `next/font` for fonts, `next/image` for images, Zod for validation
- Backend & `/admin`: Supabase (Postgres with RLS on every table, Auth with Google + `admin_users` allowlist, Storage)
- Services (per `BACKEND.md`): Razorpay Standard Checkout (test mode until launch), Cloudflare Turnstile, Resend, Recharts, Google Search Console, GitHub Actions (CI + weekly encrypted DB backup)
- Hosting: keep code portable (no Vercel-only storage, DB or auth). Deploy target is open until the owner chooses Vercel Pro, Netlify, or Cloudflare (do not launch a commercial payment site on Vercel Hobby)
- npm. No paid fonts or paid assets. Add a dependency only when it saves real work; say why

## Hard rules
1. Never invent facts: no invented prices, dates, ratings, testimonials, traveller counts, awards, certifications, founding year, email, address, policy text, or itineraries. Real prices, dates, and policy pages must be entered by the owner.
2. Never add safety claims beyond the seven in `docs/CONTENT.md` unless explicitly added by the owner in Settings.
3. Initial seeded destinations are strictly the seven listed in `docs/CONTENT.md` (no Amba Forest, no Tadoba). Future destinations may be created by the owner/editor through `/admin`.
4. Bookings and payments go through Razorpay Standard Checkout (test mode until KYC, policies, and real prices are ready). Never trust client-sent amounts; webhooks are the source of truth; card/UPI details never touch our server.
5. No stock or AI-generated photos of children shown as this company's camps. Photos showing identifiable children cannot be published without confirmed written parental consent. Keep landscape credits intact.
6. The reference images are inspiration. Do not copy their layouts, text, photos or logos, and never ship them in `public/`.
7. Do not hard-code user-facing copy or contact details in components: keep UI chrome/fallbacks in `src/content/` and editable business content in Supabase (seeded from `src/content/`, keeping `src/lib/content/` async signatures stable).
8. Do not redraw or recolour the logo.
9. Security: RLS on every table; service-role key server-only; verify admin allowlist and role (`owner`/`editor`) on the server for every read and write; never commit secrets or backups; `.env.example` holds names only.

## Working style
- Work one stage of `BACKEND_PROMPTS.md` at a time, then stop and report.
- Before reporting: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build` all pass.
- Check pages at 360, 768, 1280 and 1440 px. Use screenshots if you can; if not, say so.
- Never ask the user to paste secrets into chat.
- If something is missing or contradictory, ask. Do not guess.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
