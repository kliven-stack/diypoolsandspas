# diypoolsandspas.com — Astro clone

A static [Astro](https://astro.build) rebuild of the WordPress/Elementor site at
`https://diypoolsandspas.com`, cloned to match the original's rendering. Built and
verified per `../MIGRATION-PLAYBOOK.md`.

**101 URLs migrated** — 19 pages, 45 blog posts, the category and author archives,
23 day archives, the paginated listings — plus a client-side `/search/` page, an RSS
feed, and the theme's 404 template, all of which WordPress served and a static clone
would otherwise drop.

```bash
npm install
npm run dev            # http://localhost:4321
npm run build          # → dist/
```

---

## How the clone works

The site's design lives in Elementor's compiled CSS. Rather than re-deriving those
rules by hand, the build **ships them verbatim in the original cascade order** and
ports the rendered markup — the approach the playbook prescribes for Breakdance
(§7.1–7.2), which applies cleanly here because this site's LiteSpeed cache emits one
external file per WordPress stylesheet handle. Fidelity is structural, not
re-derived.

```
src/
  data/pages.json        one record per URL: path, title, body class, stylesheet
                         order, and which fragments to assemble
  fragments/*.html       Elementor's rendered markup — page content, plus 16
                         deduplicated header/footer/popup variants
  layouts/BaseLayout.astro   reproduces the original <head>, including the exact
                         stylesheet cascade
  pages/[...slug].astro  one route renders every cloned URL
  pages/search.astro     replaces WordPress's /?s= lookup
  pages/404.astro        the theme's 404 template → dist/404.html
  pages/feed.xml.ts      replaces WordPress's /feed/
  scripts/elementor.js   replaces all of the WordPress JavaScript
  components/            ContactForm, PageContent
public/
  wp/css/                60 stylesheet handles + 7 inline blocks, unmodified
  wp/fonts/              self-hosted latin woff2 (Roboto, Poppins, Cabin, Lato)
  wp/js/                 the third-party embed loaders that live inside the markup
  wp/emoji/              the emoji images WordPress substitutes at runtime
  wp-content/uploads/    every image and video the pages reference
```

### The JavaScript

`src/scripts/elementor.js` (~700 lines, no dependencies) replaces jQuery,
elementor-frontend, elementor-pro-frontend, SmartMenus, e-sticky, Swiper, e-gallery
and imagesLoaded. It reproduces the **DOM contract** those bundles created — the
classes, inline styles and injected nodes the compiled CSS depends on — rather than
re-inventing the behaviour. Every contract was read off the live site's post-init
DOM with `scripts/inspect-live.mjs`:

| Feature | Contract reproduced |
| --- | --- |
| Sticky header | `elementor-sticky--active`, inline `position:fixed`, a visibility-hidden `elementor-sticky__spacer` clone, `elementor-sticky--effects` past a 5px offset |
| Nav menu | SmartMenus' `has-submenu` / `aria-*` annotations, 250 ms hover-open, **500 ms close delay** so the pointer can cross the gap (playbook §3.11), click toggle, outside-click close |
| Burger menu | `elementor-active` on the toggle, `--menu-height` on the panel, Elementor's "stretch" width/left placement |
| Background lazy-load | `e-lazyloaded` via IntersectionObserver — Elementor prints a stylesheet that blanks backgrounds on the 4th+ container until JS lifts it |
| Gallery | `e-gallery-grid` plus `--columns` / `--hgap` / `--aspect-ratio` custom properties, per-tile `--column` / `--row`, thumbnails painted as backgrounds |
| Carousel | Swiper's class contract (`swiper-initialized`, `swiper-slide-active`, loop clones, bullets), autoplay, drag |
| Search widget | reveals `.e-search.hidden` after measuring icon widths into two custom properties |
| Popup | Elementor's `dialog-widget` chrome; the template is parked out of the flow until opened, as Elementor does |
| Lightbox | our own `<dialog>` viewer rather than a clone of Elementor's Swiper slideshow — see below |
| Background video | `.elementor-background-video-container` prepended into `.e-con-inner` |
| Countdown | ticks from `data-date`, clamped at zero |
| Background video | sets `src` on the `<video>` WordPress already rendered — Elementor's JS only fills the source in — then scales it from the *section* so it covers rather than letterboxes |

### Environment

| Variable | Purpose |
| --- | --- |
| `PUBLIC_SITE_URL` | canonical URLs and sitemap. Defaults to the production domain. |
| `PUBLIC_CONTACT_ENDPOINT` | Growthmap lead endpoint the form POSTs to (playbook §4b). **Not yet set.** |
| `PUBLIC_FORM_MODE` | `growthmap` (default) or `embed` to force the original iframes back. |

See `.env.example`.

### The gallery lightbox

Elementor's lightbox is a Swiper slideshow with a share/zoom/fullscreen header bar,
loaded from its JS bundle. Rather than clone that, the gallery opens the same
`<dialog>`-based viewer we built for allprodogs: `showModal()` supplies the focus
trap, the backdrop and Escape-to-close, with round controls, arrow-key navigation
and a position counter. Hover and keyboard focus use the kit's blue, `#2980b9`.

Its controls carry `gm-` class names and reset their own background, border and
padding. That is not tidiness — the Hello theme styles every bare `button`, and its
`:hover`/`:focus` rule paints `#c36`. Since `showModal()` autofocuses the close
button, an unreset control opens bright pink.

---

## Forms

The WordPress pages embed three **LeadConnector / GoHighLevel** widgets as iframes,
served from the client's own `links.diypoolsandspas.com` subdomain. Unlike the
third-party forms in playbook §7.5, these do **not** die with the WordPress site —
they are a separate SaaS the client controls.

So the swap is staged and automatic:

- `src/components/ContactForm.astro` implements the playbook §4b pattern — a static
  form that POSTs FormData straight to `PUBLIC_CONTACT_ENDPOINT`, with a honeypot,
  `aria-live` status, in-flight button disable and native validation. Its field set
  and copy were read off the live widget.
- **While `PUBLIC_CONTACT_ENDPOINT` is empty the original embeds are kept**, so a
  deploy before the endpoint exists never ships a dead form. Set the variable in
  Vercel and our form takes over on the next build; `PUBLIC_FORM_MODE=embed` forces
  the embeds back.
- It replaces the two lead forms (the registration form on `/diy-program/`,
  `/calculator/` and the `/learn-more-first/` popup, and the referral form on
  `/referral/`). The **multi-step survey** on `/how-it-works/` and the **Calendly**
  embed on `/gc-home-contractor/` are left as they are — those are booking and
  funnel flows, not contact forms, and rebuilding them is a separate decision.

---

## Verification

Measured, not eyeballed (playbook §2).

```bash
npm run build
node scripts/serve.mjs &      # serves dist/ on :4321, like production

npm run compare               # computed-style + bounding-box diff vs production
npm run compare:video         # background-video geometry, with media loaded
npm run functional            # behaviour the style diff cannot see
npm run audit                 # every internal link and asset resolves in dist/
npm run verify:form           # the Growthmap form path, against a mock endpoint
```

`compare` loads each page from production and from the clone at **1440 / 900 /
390 px** and diffs position, size, font, colour, background, display, padding,
margin and text-align for every element with an Elementor `data-id`, plus the page
landmarks and total document height. Results land in `_extract/compare-report.json`.

Making that diff trustworthy took four adjustments, each of which was otherwise
inventing differences that were not there:

- carousels are pinned to their first slide, since both sides autoplay;
- video, the third-party form widgets and analytics are blocked on both sides;
- measurement waits for `document.fonts.ready` — production serves large
  unsubsetted TTFs and swaps them in much later than the clone's woff2, which
  changes where text wraps;
- production's emoji images are served from the local mirror, because s.w.org
  rate-limits repeated headless traffic and a failed one falls back to alt text.

Blocking media has a cost: production only sizes its background-video player once
the file loads, so the main sweep cannot judge that geometry. `npm run compare:video`
covers it separately, loading the videos for real on both sides.

`npm run functional` covers what geometry cannot: hover menus including the
pointer's trip across the gap to the submenu, the burger panel at two widths,
sticky behaviour, accordion, carousel autoplay and pagination, gallery columns and
the lightbox, the popup, video playback, the countdown, and a search round-trip.

### Where it currently stands

Last full run, against production on 2026-08-19:

| Check | Result |
| --- | --- |
| `npm run compare` | **303 comparisons — 101 URLs × 3 widths, 8,808 landmark nodes, 0 differences** |
| `npm run compare:video` | 18 background-video boxes across 6 pages × 3 widths, all matching |
| `npm run functional` | 64/64 passed |
| `npm run audit` | 7,924 references; no broken link beyond the four production already has |
| `npm run verify:form` | 10/10 passed against a mock endpoint |

---

## Rebuilding the source data from the live site

The generated data is committed, so a plain `npm run build` needs none of this. To
re-pull from WordPress:

```bash
npm run crawl      # every sitemap URL + everything linked from a crawled page
npm run css        # download each stylesheet handle
npm run extract    # split pages into fragments + src/data/pages.json
npm run fonts      # self-host the Google families Elementor requests
npm run media      # mirror every referenced image and video
npm run video      # re-encode the oversized source videos
npm run images     # re-compress the uploaded JPEG/PNG in place
npm run search     # rebuild the search index
```

`_extract/html/` (the crawl cache) and `_extract/video-src/` (the original video
files) are deliberately untracked; `npm run crawl` and `npm run media` restore them.

---

## Deviations from the playbook, and why

- **Astro 7, not Astro 5.** Astro 5 is two majors behind; the newest sibling project
  in this folder (`allprodogs`) is already on 7. Same `output: 'static'` architecture.
- **Elementor's compiled CSS is shipped verbatim** instead of being re-derived as
  Tailwind rules. See "How the clone works" above. Tailwind v4 is still installed and
  carries the Elementor kit tokens in `src/styles/global.css`, and styles the one
  component we author (the contact form).
- **Tailwind's content detection is scoped to `src/components` and `src/pages`**
  (`source(none)` + explicit `@source`). This is not optional for a markup port:
  with the default scan Tailwind generated utilities for class names it shares with
  WordPress — `.size-full{width:100%;height:100%}`, which WordPress puts on every
  full-size image figure, plus `.hidden`, `.container`, `.block`, `.table`,
  `.static`. Blog posts rendered 2.3× too tall until this was fixed.
- **Images use the original `<img>`/`srcset` markup**, not `astro:assets`. Porting
  rendered markup rules out build-time image components; instead the uploads are
  re-compressed in place (`npm run images`, 231 MB → 95 MB) at identical pixel
  dimensions, so nothing about the rendering changes. PNGs are re-encoded losslessly
  — a palette re-encode saves more but bands the photographic PNGs in the posts.
- **Videos are re-encoded** (`npm run video`, ~1 GB → 151 MB). Not a preference:
  GitHub rejects files over 100 MB, and the largest original is 291 MB.

## Original-site bugs, cloned as-is

Reproduced faithfully rather than quietly fixed. Each has a short fix if the client
wants it.

| Bug | Detail |
| --- | --- |
| Broken internal links | `/live-event-3/` (linked from 13 posts), `/getquote/` (2 pages) and `/blog/coldplunge/affordable-cold-plunge/` all 404 on production. `/blog/` 404s too — the blog index is `/blog-resources/`. |
| Expired countdown | The countdown on `/live-event-thank-you/` targets 1 Nov 2025, so it has rendered `00 00 00 00` since. |
| ~1 GB of raw video | A 291 MB testimonial MP4, a 234 MB `.mov`, and five more between 27 and 124 MB, served straight to visitors. Re-encoded here (see the deviations above); the WordPress site still serves the originals. |
| A `.mov` in a `<video>` | `/diy-program/` plays `review.mov`. QuickTime in a `<video>` is unreliable outside Safari and Chrome; an MP4 would be safer. |
| Unsubsetted TTF fonts | Elementor requested Roboto and Poppins from Google in every weight, delivered as full TTFs with no `unicode-range` and no `font-display`. Self-hosted woff2 here. |
| Mixed-case permalinks | Five in-body links use capitalised slugs that only resolve because WordPress matches case-insensitively; `vercel.json` redirects them. |
| Emoji as images | WordPress swaps emoji for images from `s.w.org`, adding a third-party request and shifting line heights. Cloned, but mirrored locally. |

## Deployment

Import at vercel.com/new; the standard config needs no settings. `vercel.json`
carries the security headers plus the redirects WordPress used to handle:
`/live-event/` → `/diy-program/`, `/?s=…` → `/search/?s=…`, and five mixed-case
permalinks that only resolved because WordPress matches case-insensitively.

Before cutover, set `PUBLIC_CONTACT_ENDPOINT` and redeploy so the Growthmap form
replaces the LeadConnector embeds.
