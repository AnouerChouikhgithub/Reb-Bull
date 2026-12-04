# Performance notes — Prends tes ailes

This file records the techniques the entry relies on and the fields where the
measurements go. Every number below comes from a real run; nothing is estimated.

Measured 2026-12-04 on commit `a7aa87d`, Windows 11 Pro 10.0.26300, Intel Core
i5-11300H, 8 GB RAM, Chrome 158.0.8127.108, production build served by
`npm run preview` on 127.0.0.1:4173. MiB = 1024² B. Method and full tables:
`AUDIT.md` §2 and §1.

## Budget

| Item | Limit | Target | Measured |
| --- | --- | --- | ---: |
| Peak process memory while browsing the site | ≤ 300 MB | < 150 MB | 58.9 MiB page renderer private (peak, 5 runs); 484.9 MiB for all Chrome processes private (a blank tab already uses 265–275 MiB) |
| Page JavaScript, transferred (gzip) | | | 100 557 B |
| Page CSS, transferred (gzip) | | | 12 173 B |
| First load of `/fr/`, all requests | | | 20 requests, 518 169 B on the wire (cache disabled) |

## How to fill the measurement fields

Run these from `frontend/`, then paste the real values into the tables.

```bash
npm ci
npm run build
npm run preview      # then open the printed loopback URL
```

- Bundle sizes: the `vite build` output prints raw and gzip sizes per asset;
  `dist/assets` holds the emitted files.
- Memory: Chrome DevTools → Performance monitor or the browser's task manager,
  with one tab on the page. Record the value at rest and the peak while
  stepping through every gallery slide.
- Core Web Vitals: DevTools → Lighthouse (mobile preset) or the Performance
  panel trace.

## Techniques in the build

### JavaScript

| # | Technique | Where | Why it helps | Measured effect |
| --- | --- | --- | --- | --- |
| 1 | Secondary pages are `React.lazy` + `Suspense` | `src/AppShell.jsx` | Story, athlete, search, contact and privacy code are not part of the first load; each is fetched when its route opens. | Five separate chunks, 24 453 B raw / 8 254 B gzip in total, absent from the 20-request first load |
| 2 | One React root, no animation or state library | `src/main.jsx` | Keeps the dependency graph limited to React, React DOM and the icon set already in `package.json`. | |
| 3 | Sections render from small data modules, not generated markup | `src/data/disciplines.js`, `src/data/events.js` | Stable ids and arrays keep the components declarative and let the bundler drop unused branches. | |
| 4 | Locale dictionaries are split per sprint and merged once | `src/i18n/parts/*.json`, `src/i18n/I18nProvider.jsx` | Copy is data, so no translation strings are hard-coded inside components. Trade-off: the eager `import.meta.glob` bundles all three locales — measure whether that is worth splitting. | The eager glob ships all three locales: the main chunk is 311 341 B raw and contains 14 756 Arabic characters (see `AUDIT.md` §5.3) |
| 5 | Built-in `Intl` date formatting | `src/sprints/D/index.jsx` | No date library; dates follow the active locale. | |

### Images and media

| # | Technique | Where | Why it helps | Measured effect |
| --- | --- | --- | --- | --- |
| 6 | Every gallery scene ships exactly two widths, 320 px and 1280 px, as WebP | `src/sprints/C/images/`, `CREDITS.md` | No full-resolution originals are downloaded or published. | 12 files, 665 885 B for the whole image set; the two widest slides are 119 422 B and 118 506 B |
| 7 | Only the displayed slide is mounted at 1280 px | `src/sprints/C/PhotoGallery.jsx` | The page never holds six full-size bitmaps at once. | |
| 8 | Neighbouring slides are pre-warmed at the same 1280 px width, then dropped | `src/sprints/C/PhotoGallery.jsx` | Nav arrows feel instant without loading larger files than the stage shows. | Costs 206 384 B on the first load of `/fr/` (current + 2 neighbours, 54 % of the 379 126 image bytes) because the preload starts before the gallery is visible |
| 9 | Thumbnails use `loading="lazy"` and `decoding="async"` | `src/sprints/C/PhotoGallery.jsx` | The 320 px rail stays off the critical path. | |
| 10 | Assets imported with `?no-inline` | `src/sprints/C/galleryImages.js` | WebP files are emitted as files instead of being inlined into the JavaScript bundle. | |
| 11 | No third-party image, font or script request | `src/styles/fonts.css`, `index.html` | No CDN, no third-party font download (both faces are self-hosted), no analytics or tag manager on the page. | |

### CSS

| # | Technique | Where | Why it helps | Measured effect |
| --- | --- | --- | --- | --- |
| 12 | Design tokens and one cascade, `@import`s inlined at build time | `src/styles/index.css` | One stylesheet request, one parse; no runtime style injection. | |
| 13 | Section styles live next to their section | `src/sprints/A/design-system.css`, `src/sprints/B/disciplines.css`, `src/sprints/C/gallery.css`, `src/sprints/D/events.css` | Keeps each sprint's CSS reviewable and avoids dead selectors from a single global file. | |
| 14 | Logical properties (`margin-block`, `padding-inline`, `text-align: start`) | section stylesheets | Arabic RTL needs no second stylesheet, so only one CSS bundle ships. | |
| 15 | Transitions list explicit properties, never `transition: all` | `src/styles/base.css`, `src/sprints/A/design-system.css` | Avoids accidental layout/paint work on unrelated properties. | |
| 16 | `prefers-reduced-motion` disables animation and transitions | `src/styles/base.css`, `src/sprints/A/design-system.css` | Cheaper paint path for visitors who ask for less motion. | |

### Rendering and interaction

| # | Technique | Where | Why it helps | Measured effect |
| --- | --- | --- | --- | --- |
| 17 | Theme is one `data-theme` attribute on `<html>`, applied before first paint | `index.html`, `src/theme/ThemeProvider.jsx` | No flash of the wrong palette and no re-render of the page tree to switch palettes. | |
| 18 | View Transitions is optional and feature-detected | `src/theme/ThemeProvider.jsx` | Browsers without it fall back to a short colour transition instead of extra work. | |
| 19 | Language is a client route (`/en/`, `/fr/`, `/ar/`) with no reload | `src/i18n/I18nProvider.jsx`, `src/i18n/languageRoutes.js` | Switching language re-renders text only; nothing is fetched again. | |
| 20 | Filtering and search run in memory over small arrays | `src/sprints/B/index.jsx`, `src/sprints/D/index.jsx` | No request per keystroke. | |
| 21 | Forms validate locally before any network call | `src/hooks/useFormValidation.js`, `src/components/Contact.jsx` | Invalid submissions never reach the function. | |

### Build configuration

| # | Technique | Where | Why it helps | Measured effect |
| --- | --- | --- | --- | --- |
| 22 | `sourcemap: false` in the production build | `vite.config.js` | No map files are published with the build. | |
| 23 | `target: 'es2020'` | `vite.config.js` | Avoids legacy transpilation output for browsers the entry supports. | |
| 24 | Separate chunk for the lazy detail dialog | build output | Confirms technique 1 reaches the bundle. | |

## Measurement log

Fill one row per run. Leave "Measured" empty until it comes from a real run.

| Date | Commit | Machine / browser | Metric | Method | Measured |
| --- | --- | --- | --- | --- | ---: |
| 2026-12-04 | `a7aa87d` | i5-11300H / Chrome 158.0.8127.108 | Initial JS transferred (gzip) | build output + CDP network, cache disabled | 100 557 B |
| 2026-12-04 | `a7aa87d` | i5-11300H / Chrome 158.0.8127.108 | Initial CSS transferred (gzip) | build output + CDP network, cache disabled | 12 173 B |
| 2026-12-04 | `a7aa87d` | i5-11300H / Chrome 158.0.8127.108 | Gallery images, first slide only | CDP network, cache disabled | 206 384 B (3 × 1280 px images) |
| 2026-12-04 | `a7aa87d` | i5-11300H / Chrome 158.0.8127.108 | Heap at rest | CDP heap after forced GC, 5 runs | 1.92 MiB |
| 2026-12-04 | `a7aa87d` | i5-11300H / Chrome 158.0.8127.108 | Heap peak, all slides visited | CDP heap after forced GC, 5 runs | 2.16 MiB |
| — | — | — | LCP | Lighthouse mobile | not measured (Lighthouse not installed) |
| — | — | — | INP | Lighthouse / field data | not measured |
| — | — | — | CLS | Lighthouse mobile | not measured |

## Known limits and things to measure before claiming a win

- Every route is prerendered to static HTML (141 pages) so the first paint
  carries real markup, but the browser still renders the tree again with
  `createRoot` before it is interactive; hydration is the first item in
  `docs/ROADMAP.md`.
- All three locale dictionaries are bundled because the i18n parts use an eager
  glob. Splitting them per route is a candidate optimisation, not an
  implemented one.
- The gallery preloads two 1280 px neighbours; that is a deliberate
  latency/bandwidth trade-off and should be checked against the memory budget.
- No performance claim in this project should be made from the build output
alone: measure the running page.
- The 300 MB budget only means something per tab. Measured: the page renderer
  peaks at 58.9 MiB private, while the whole Chrome instance peaks at 484.9 MiB
  private and a blank tab already uses 265–275 MiB. Always name the metric.
- Repeated browsing is not proven stable: 20 cycles of scroll → gallery → video
  → filters → pages → language/theme raised renderer private memory from 62.0
  to 107.1 MiB while the JS heap stayed flat (2.84 → 3.38 MiB) and the live DOM
  returned to 358 nodes. A heap snapshot comparison is still needed; see
  `AUDIT.md` §2.
