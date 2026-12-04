# Performance notes — Prends tes ailes

This file records the techniques the entry relies on and the fields where the
measurements go. **Every measurement field is intentionally empty**: no number
here is estimated or invented. Fill them in from a real run on your machine and
state the machine, browser and build commit next to them.

## Budget

| Item | Limit | Target | Measured |
| --- | --- | --- | ---: |
| Peak process memory while browsing the site | ≤ 300 MB | < 150 MB | |
| Page JavaScript, transferred (gzip) | | | |
| Page CSS, transferred (gzip) | | | |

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
| 1 | Secondary pages are `React.lazy` + `Suspense` | `src/AppShell.jsx` | Story, athlete, search, contact and privacy code are not part of the first load; each is fetched when its route opens. | |
| 2 | One React root, no animation or state library | `src/main.jsx` | Keeps the dependency graph limited to React, React DOM and the icon set already in `package.json`. | |
| 3 | Sections render from small data modules, not generated markup | `src/data/disciplines.js`, `src/data/events.js` | Stable ids and arrays keep the components declarative and let the bundler drop unused branches. | |
| 4 | Locale dictionaries are split per sprint and merged once | `src/i18n/parts/*.json`, `src/i18n/I18nProvider.jsx` | Copy is data, so no translation strings are hard-coded inside components. Trade-off: the eager `import.meta.glob` bundles all three locales — measure whether that is worth splitting. | |
| 5 | Built-in `Intl` date formatting | `src/sprints/D/index.jsx` | No date library; dates follow the active locale. | |

### Images and media

| # | Technique | Where | Why it helps | Measured effect |
| --- | --- | --- | --- | --- |
| 6 | Every gallery scene ships exactly two widths, 320 px and 1280 px, as WebP | `src/sprints/C/images/`, `CREDITS.md` | No full-resolution originals are downloaded or published. | |
| 7 | Only the displayed slide is mounted at 1280 px | `src/sprints/C/PhotoGallery.jsx` | The page never holds six full-size bitmaps at once. | |
| 8 | Neighbouring slides are pre-warmed at the same 1280 px width, then dropped | `src/sprints/C/PhotoGallery.jsx` | Nav arrows feel instant without loading larger files than the stage shows. | |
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
| | | | Initial JS transferred (gzip) | build output | |
| | | | Initial CSS transferred (gzip) | build output | |
| | | | Gallery images, first slide only | DevTools network | |
| | | | Heap at rest | DevTools memory | |
| | | | Heap peak, all slides visited | DevTools memory | |
| | | | LCP | Lighthouse mobile | |
| | | | INP | Lighthouse / field data | |
| | | | CLS | Lighthouse mobile | |

## Known limits and things to measure before claiming a win

- Every route is prerendered to static HTML (81 pages) so the first paint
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
