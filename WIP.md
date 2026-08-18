# Work in progress — resume notes

Paused 2026-08-18. Delete this file when the migration is signed off.

## Where things stand

The clone builds (`npm run build` → 101 pages) and measures clean against
production so far: the homepage and a representative blog post show **0 computed-style
diffs across 144 / 26 landmark nodes at 1440 / 900 / 390 px**.

Done:

- Crawl of all 101 live URLs (19 pages, 45 posts, category/author/date archives,
  paginated listings) → `_extract/html/`, split into fragments in `src/fragments/`.
- Elementor's compiled CSS shipped verbatim in the original cascade order
  (`public/wp/css/`, 60 handles + 7 inline blocks), Google Fonts replaced with
  self-hosted latin woff2.
- All 966 media assets mirrored; ~1 GB of raw camera footage re-encoded to 151 MB
  (originals kept out of git in `_extract/video-src/`).
- `src/scripts/elementor.js` replaces jQuery + elementor-frontend + elementor-pro +
  smartmenus + e-sticky + swiper + e-gallery, reproducing the DOM contracts read off
  the live site.
- Static `/search/` page + index replacing WordPress's `/?s=`.
- `ContactForm.astro` (playbook §4b) with the LeadConnector embeds kept as the
  fallback until `PUBLIC_CONTACT_ENDPOINT` is set.

## Next steps

1. **Re-run the full fidelity sweep.** It was interrupted by the Tailwind fix below,
   so every earlier result is stale.
   ```
   npm run build && node scripts/serve.mjs &      # serves dist/ on :4321
   node scripts/compare.mjs                       # 101 pages × 3 widths, ~90 min
   ```
   Read `_extract/compare-report.json`; anything left should be triaged the same way
   the two findings below were.
2. **Functional tests** — still to write: nav hover/gap-crossing at each breakpoint,
   burger panel, accordion single-open, carousel autoplay + bullets + loop, gallery
   grid + lightbox, popup trigger on `/learn-more-first/`, countdown, search
   round-trip, and a link crawl of the built output for 404s.
3. **Image optimisation pass** — 231 MB of unoptimised JPEG/PNG is still shipped
   as-is. Re-compress in place with sharp (no markup change), then re-run the sweep.
4. **README**, final commit, and the push commands from the kickoff.

## Two findings worth remembering

- **Tailwind's content detection collided with WordPress class names.** With the
  default scan, Tailwind emitted `.size-full{width:100%;height:100%}` — which
  WordPress puts on every full-size image figure — plus `.hidden{display:none}`,
  `.container`, `.block`, `.table`, `.static` and more. Blog post pages rendered
  2.3× too tall. Fixed by `source(none)` + explicit `@source` in
  `src/styles/global.css`. Worth adding to the playbook: any migration that ports
  builder markup verbatim needs Tailwind's source detection scoped.
- **Elementor's search widget ships hidden** (`.e-search.hidden`) and is revealed by
  JS on init, after measuring two icon widths into custom properties. Handled in
  `initSearch()`.

## Original-site bugs found so far (for the summary)

- 1 GB of unprocessed video: a single 291 MB testimonial `.mp4`, and a 234 MB
  `.mov` that Firefox may refuse to play.
- Google Fonts served as full unsubsetted **TTF** files, every weight, no
  `font-display`.
- Countdown on `/live-event-thank-you/` expired 2025-11-01, so it renders all zeros.
- Broken internal links: `/live-event-3/`, `/getquote/`,
  `/blog/coldplunge/affordable-cold-plunge/` all 404 on production.
- Five internal links use mixed-case permalinks that only work because WordPress
  matches case-insensitively (redirects added in `vercel.json`).
- `/blog/` itself 404s; the blog index lives at `/blog-resources/`.
