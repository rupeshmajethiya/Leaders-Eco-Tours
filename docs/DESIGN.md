# Design

## Idea
**From the Himalaya to the Sahyadri.** An Indian outdoor organiser with two decades of journeys. It should feel like open air and real terrain, and still reassure a parent.

One bold moment (the hero), one signature device (the destination trail), everything else calm.

## References (`references/`)
| File | Take | Leave |
|---|---|---|
| `ref-1-indonesia.jpg` | Full-bleed landscape, very large place-led type, tall destination images | Near-black page, rankings, slider counter |
| `ref-2-triplio.jpg` | Giant wordmark sitting behind a mountain ridge; clean white section after the hero | Booking bar, prices, rounded-card grid |
| `ref-3-iceland.jpg` | Person in the foreground giving scale; editorial, layered composition | Image-filled letters, stats row, ratings, cream background |

Where references conflict with this file, this file wins.

## Colour
| Token | Hex | Use |
|---|---|---|
| `forest` | `#1B4535` | Headings, safety section, footer |
| `teal` | `#105B61` | Links, secondary surfaces, sky depth |
| `orange` | `#DD633C` | Logo accent, the trail line, small marks. Not for text |
| `orange-deep` | `#B4471F` | Primary buttons (white text) |
| `mist` | `#F4F8F6` | Alternate background |
| `ink` | `#14261F` | Body text |

White is the main background. Earth brown only if a photo calls for it. No gradients as decoration.

## Type
Both from Ek Type, a Mumbai foundry, via `next/font/google`. Both families have Devanagari counterparts if Hindi or Marathi is added later.
- **Anek Latin** (variable width and weight): display. Hero name at weight 800, condensed (width about 80)
- **Mukta** 400/600: body, navigation, forms

Scale: body 18px desktop, 16px minimum mobile. Line length under 70 characters. Sentence case, except the company name. No tracked-out eyebrow labels.

**Name and tagline:** tagline size is 40-45% of the name size at every breakpoint, e.g. name `clamp(3.5rem, 10vw, 8.5rem)`, tagline 0.42 of it. The tagline may wrap to two lines on phones.

## Layout
Left aligned on a 12-column grid, max width 1200px. Images may bleed to the edge.

```
HERO (min 88svh)
| logo        Programmes Destinations Safety Contact   [Enquire now] |  white header
| sky                                                              |
|  LEADERS                                                         |
|  ECO TOURS          <- ridge and people overlap lower letters    |
|  Explore. Experience. Learn. Lead.                               |
|        /\      /\__      (foreground ridge + trekking group)     |
|  one line of copy   [Enquire now]  WhatsApp us                   |

INTRO        text (7 cols)            | "20+ years" statement (4 cols)
PROGRAMMES   list of 5 large rows: name | short text | image. Not five equal cards
DESTINATIONS the trail (below)
WHY          4 short statements, plain, divided by space
SAFETY       forest background, 5 items in a calm two-column checklist
PARENTS      text | labelled example of a daily update
CONTACT      phone and WhatsApp (large) | enquiry form
```

Overlap must never hide letters so much that the name is hard to read. Keep the tagline and buttons on a solid or scrimmed area with AA contrast.

## Signature: the destination trail
Seven stops ordered north to south on one orange route line, grouped Himalaya, Aravalli, Western Ghats. Each stop has a tall photo, name and state.
- Desktop: the list of stops beside a large photo that changes on hover **and** keyboard focus
- Mobile: a vertical trail, photo under each name, no hover dependency
- It is a stylised route, **not a map**. Do not draw India's outline or borders

## Imagery
No real photos yet. Build `<Photo>` with a placeholder made of layered SVG ridges in the palette, with alt text and the needed subject recorded in content. Swapping in a file must need only a content change. See `public/photos/README.md`.

## Indian context
Real Indian places, Indian phone format, WhatsApp-first contact, Indian English spelling (organise, programme), `en-IN`. No flags, mandalas or tricolour decoration.

## Motion
One restrained hero parallax between sky, name and ridge; the trail line drawing as it enters view; feedback on user actions. No fade-up on every section. Honour `prefers-reduced-motion`.

## Quality floor
- Header logo: `logo-mark.png` plus live text on small screens; `logo-full.png` in the footer only on a light panel
- Tap targets 44px or more; visible focus; keyboard-usable menu; skip link
- Mobile: a fixed bottom bar with Call and WhatsApp that does not cover form fields
- Lighthouse mobile: 90+ performance, 95+ accessibility, SEO and best practices
