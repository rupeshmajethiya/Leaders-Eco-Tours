# Backend-ready architecture

Build the frontend so a backend replaces two modules, not the UI.

## Structure
```
src/
  app/              routes, metadata, sitemap, robots
  components/       ui/ and sections/
  content/          site.ts, programmes.ts, destinations.ts, safety.ts
  lib/
    content/        getProgrammes(), getDestinations(), getSiteSettings()
    enquiries/      schema.ts, submit.ts, whatsapp.ts
  types/
```

## Rules
- Components receive data as props. Only `lib/content` imports from `content/`. Getters are `async`, so a database or CMS can replace them unchanged.
- Each record has a stable `id` / `slug`, `order` and `published` flag.
- The form calls only `submitEnquiry(input)`.
- `NEXT_PUBLIC_ENQUIRY_MODE` = `whatsapp` (default) or `api`. Provide `.env.example`.
- Do not use `output: 'export'`; server routes will be needed later.

## Enquiry schema (Zod, shared by client and future server)
| Field | Rule |
|---|---|
| `name` | required, 2-80 (the adult or college student enquiring) |
| `phone` | required, Indian mobile; accept spaces and optional +91, store as `+91XXXXXXXXXX` |
| `enquirerType` | parent, school, college-student, other |
| `ageGroup` | 6-10, 11-13, 14-17, college, school-group |
| `programmeId` | optional |
| `destinationId` | optional, plus "not sure" |
| `preferredMonth` | optional |
| `groupSize` | optional, integer 1-1000, shown for schools |
| `message` | optional, max 500 |
| `consent` | must be true |

Do not ask for a child's name, date of birth, health details or photo.

## WhatsApp mode
Validate, compose a readable message, open the `wa.me` link. Never claim the enquiry was received. Offer a copy-able fallback link if the window is blocked.

## Future API contract (document only, do not implement)
`POST /api/enquiries` with the schema above as JSON
- `201 { "id": string }`
- `400 { "error": "validation", "fields": { [name]: string } }`
- `429 { "error": "rate_limited" }`
- `500 { "error": "server" }`

`api` mode in `submit.ts` is written against this contract, with loading, success and error states, and tested with a mock.

## When the backend is built
Server-side validation, rate limiting, spam honeypot, secrets only in server environment variables, restricted access to enquiry data, a retention period, and an updated privacy note checked against India's Digital Personal Data Protection Act.
