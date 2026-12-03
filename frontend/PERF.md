# Baseline performance snapshot

Recorded: 2026-12-03

Environment: Windows (Git Bash), Node per `engines` (`>=22.13.0`), Vite 7.3.8.
Commands: `npm ci` then `npm run build` (i18n check → client build → SSR build → prerender → build check).
Raw sizes are bytes as written to disk; gzip sizes are `gzip -c <file> | wc -c`.

## Totals

| Path | Size (bytes) | Size (MiB) | Files |
| --- | ---: | ---: | ---: |
| `dist/` (full build output) | 82,048,825 | 78.2 | 480 |
| `public/` (static source assets) | 79,389,746 | 75.7 | 465 |
| `dist/assets/` JS | 2,369,016 | 2.26 | — |
| `dist/assets/` CSS | 100,767 | 0.10 | — |

`public/` is the dominant weight: media (334 `.webp`, 71 `.jpg`, 24 `.jfif`, 9 `.jpeg`, 7 `.mp4`, 4 `.pdf`, 3 `.png`, 3 `.JPG`, 8 `.svg`), copied verbatim into `dist/`.

## Bundle sizes (client build)

| Asset | Raw (kB) | gzip (kB) |
| --- | ---: | ---: |
| `assets/pdfWorker-*.js` | 1,224.13 | 375.8 |
| `assets/pdfjs-*.js` | 491.54 | 143.4 |
| `assets/index-*.js` (app entry) | 224.48 | 66.2 |
| `assets/react-vendor-*.js` | 153.69 | 49.3 |
| `assets/vendor-*.js` | 137.57 | 50.7 |
| `assets/modules-*.js` | 120.36 | 41.7 |
| `assets/index-*.css` | 100.31 | 17.9 |
| `assets/PetArchDiagram-*.js` | 8.70 | 2.8 |
| `assets/PdfModal-*.js` | 8.55 | 3.4 |
| `assets/vendor-*.css` | 0.46 | 0.2 |
| `index.html` (prerendered per route) | ~45 | — |

PDF tooling (`pdfWorker` + `pdfjs`) accounts for 1,675.4 kB raw / 519.1 kB gzip of the JS total; it is loaded for the PDF modal rather than the initial page. Prerendered routes: `/`, `/en/`, `/fr/`, `/ar/`.

## `public/` breakdown (top directories)

| Directory | Size (bytes) | Size (MiB) |
| --- | ---: | ---: |
| `public/Events` | 51,417,536 | 49.0 |
| `public/Communities` | 19,598,396 | 18.7 |
| `public/Projects` | 5,826,087 | 5.6 |

Largest single subfolders: `Events/AlgoArena2.0` (18.2 MB), `Communities/OTDDPH` (8.6 MB), `Events/ELAliaRobots1.0` (4.2 MB), `Events/SMC3.0` (4.0 MB), `Communities/IEEE` (3.9 MB).

## Build result

Build completed successfully; `scripts/check-build.mjs` reported: 4 routes, sitemap, localized social metadata, local assets and bundle budgets verified (480 files).

Note: `npm ci` reported 16 vulnerabilities (12 moderate, 3 high, 1 critical) at install time; no audit fixes were applied in this baseline.
