# Launch review

## Owner approval needed

- Hero line (DRAFT) — “Camps and educational journeys across India for children, teenagers, college students and school groups.”
- All five programme descriptions (DRAFT) in `src/content/programmes.ts`.
- Parent communication heading (DRAFT) — “Stay close to the camp, from home”.
- SEO description (DRAFT) in `src/content/launch.ts`.
- Privacy page (DRAFT) in `src/content/enquiry.ts`. Confirm the wording against actual enquiry handling before launch.
- Review the remaining copy with the owner.

## Replace or confirm

- Temporary phone and WhatsApp number in `src/content/site.ts`.
- Hero, five programme and seven destination photographs. Current imagery is illustrated terrain. See `public/photos/README.md` for sizes and consent requirements.
- Confirm banner direction and obtain written consent for identifiable children.
- Confirm whether a vector logo is available. Supplied PNG logos are in use.
- Set the final public origin using `SITE_URL` on Netlify. The Netlify subdomain can be used initially.
- Email, office address and social links remain unconfirmed and are not displayed.
- Certifications and testimonials remain absent unless supplied and approved.

## Launch configuration

WhatsApp is the default. API mode requires a future backend implementing `docs/BACKEND_READY.md`. No backend is included.

## Local checks

The mobile Lighthouse report is in `reports/lighthouse-mobile.json`. Measurements reflect the local production preview and can vary with the hosting environment. Performance, accessibility and SEO were measured. The separate best-practices category was not measured.

