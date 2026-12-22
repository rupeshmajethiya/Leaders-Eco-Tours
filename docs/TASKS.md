# Build phases

Do one phase, report, wait for approval.

## Phase 1: Foundation
Scaffold the app, tokens, fonts, types, content files and getters, header, footer, mobile action bar.
**Done when:** lint, typecheck and build pass; no copy is hard-coded in components.

## Phase 2: Hero and destination trail
The two parts that decide the look. Start with a short design plan, then build.
**Done when:** screenshots at 360 and 1440 px; name legible; tagline ratio 40-45%; trail works by keyboard and touch. **Stop for design approval.**

## Phase 3: Remaining sections
Introduction, programmes, why choose us, safety, parent communication.
**Done when:** content matches `CONTENT.md` exactly; no horizontal scroll at 360 px.

## Phase 4: Enquiry
Form, schema, both submit modes, privacy page.
**Done when:** validation errors say how to fix them; WhatsApp message is correct with `&`, emoji and Marathi text; API mode states tested with a mock; unit tests for phone normalisation and schema.

## Phase 5: Polish and launch prep
Accessibility, performance, metadata, social share image, sitemap, 404, `netlify.toml`, README with "how to edit text and photos".
**Done when:** Lighthouse targets in `DESIGN.md` met and reported; a list of remaining DRAFT lines and placeholders is produced for the owner.
