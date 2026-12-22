# Destination pages & future Admin / CMS contract

Each destination camp has its own page at `/destinations/[slug]`, generated from the data returned by `src/lib/content/index.ts`. No backend or admin panel is built yet, but the frontend is already structured so adding one replaces the static array in `src/content/destinations.ts` with database queries—with zero changes to the page components.

## Record schema (`Destination` in `src/types/content.ts`)

| Field | Type | Purpose |
|---|---|---|
| `id` | `string` | Stable unique identifier (matches `slug` initially) |
| `slug` | `string` | URL segment for `/destinations/[slug]` |
| `order` | `number` | Display order north → south |
| `published` | `boolean` | Controls visibility on the home trail, sitemap, and route |
| `draft` | `boolean` | Internal owner-approval flag (not printed on the page) |
| `name` | `string` | Place / camp name |
| `state` | `string` | Indian state |
| `region` | `string` | Range/region label (e.g. `Himalaya`, `Aravalli`, `Western Ghats`) |
| `summary` | `string` | Overview paragraph (blank shows neutral fallback copy) |
| `duration` | `string` | Optional camp duration (hidden while empty) |
| `bestSeason` | `string` | Optional season note (hidden while empty) |
| `highlights` | `string[]` | Optional camp highlight bullets (hidden while empty) |
| `inclusions` | `string[]` | Optional "What is included" list (hidden while empty) |
| `exclusions` | `string[]` | Optional "What is not included" list (hidden while empty) |
| `itinerary` | `ItineraryDay[]` | Day-by-day camp schedule (`dayNumber`, `title`, `summary`, `activities[]`). While empty, renders a calm "Detailed itinerary shared on enquiry" card |
| `programmeIds` | `string[]` | IDs of matching programmes |
| `seo` | `{ title?, description? }` | Optional page metadata overrides |
| `updatedAt` | `string?` | Optional ISO timestamp |

## Current frontend getters (`src/lib/content/index.ts`)
- `getDestinations()` → published destinations ordered by `order` with resolved hero images
- `getDestinationSlugs()` → published slugs for `generateStaticParams` and `sitemap.ts`
- `getDestinationBySlug(slug)` → destination + resolved neighbours (`prev`, `next`) + `all` published camps

## Future Admin Panel API contract (document only)

When adding a backend & admin UI (e.g., `/admin` behind authentication):

- `GET /api/admin/destinations` — list all destinations (including drafts/unpublished)
- `POST /api/admin/destinations` — create a new camp destination & generate a unique slug
- `PATCH /api/admin/destinations/:id` — update fields, itinerary days, photo, `order`, or `published`
- `DELETE /api/admin/destinations/:id` — archive/unpublish (prefer soft delete)
- Trigger Next.js `revalidatePath("/")`, `revalidatePath("/destinations/[slug]")`, and `revalidatePath("/sitemap.xml")` after every save so newly created or edited pages go live immediately.

## Security notes for the future Admin Panel
- Protect `/admin` and `/api/admin/*` with strong session authentication and server-side authorisation.
- Validate every write payload with Zod (including URL/file validation for uploaded images and EXIF stripping).
- Never allow raw HTML injection in `summary` or itinerary fields—store structured plain text.
