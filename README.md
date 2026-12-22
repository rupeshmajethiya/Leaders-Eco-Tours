# Leaders Eco Tours

A mobile-first Next.js website for camps and educational trips. The default enquiry flow opens WhatsApp for the visitor to send their message.

## Run locally

Use Node.js 22.16 or newer and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Run `npm test`, `npm run lint`, `npm run typecheck` and `npm run build` before publishing.

## Edit text

Edit the relevant files in `src/content/`. Site details and navigation live in `site.ts`, programme and destination records in their respective files, section copy in `sections.ts`, and enquiry and privacy text in `enquiry.ts`. Keep draft flags until the owner approves the wording. Update the phone display and both contact links together when the temporary number changes.

## Edit photos

See `public/photos/README.md` for filenames and sizes. Use only photographs the organiser has rights to use, with written parental consent for identifiable children. Remove location metadata. Put approved files in `public/photos/` and update the corresponding image `src` and `alt` in `src/content/imagery.ts`. The SVG terrain remains the fallback when no file is set. Keep the supplied logo unchanged.

## Netlify

Connect the repository to Netlify and use the included build configuration. Set `SITE_URL` to the final public origin for canonical URLs and the sitemap. Netlify's `URL` is used when it is absent. The free subdomain can be used initially. Keep `NEXT_PUBLIC_ENQUIRY_MODE=whatsapp` until a backend implements the contract in `docs/BACKEND_READY.md`. API mode requires that backend and a rebuild.

## Before launch

Review `docs/LAUNCH_REVIEW.md` for outstanding approvals and placeholders. The privacy text is a draft. No enquiry backend is included.

