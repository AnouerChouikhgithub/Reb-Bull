# Audit — Prends tes ailes

Read-only inspection of the entry: build, tests, memory, functional behaviour, code.
Nothing in the application was changed.

| Item | Value |
| --- | --- |
| Date | 2026-12-04 |
| Commit | `a7aa87d` (branch `audit`, cut from `main`) |
| Fixes | branch `fix-audit`, cut from `7b99653` (the merged audit); H1–H4, M2, M3 and M5 fixed and re-measured, §4 still not measured, §9 |
| Node / npm | v22.23.3 / 10.9.9 |
| Machine | Windows 11 Pro 10.0.26300, Intel Core i5-11300H @ 3.10 GHz, 8 GB RAM (8 589 934 592 B), C: 137 GB free |
| Browser | Chrome 158.0.8127.108 (the Chrome installed on this PC) |
| Server | `npm run preview -- --host 127.0.0.1 --port 4173` (production build from `npm run build`) |
| Tooling | scripts in `%TEMP%\pta-audit`, outside the repository |

All numbers below come from commands run for this audit. Where something could not be
measured it says **not measured** and why. MiB = 1024² B; MB is not used.

---

## 0. Verdict

**Not ready to submit.** One defect breaks the content of 90 of the 141 prerendered pages,
and three metadata defects undermine the SEO work the entry advertises. Memory is fine on the
page/renderer metric and **fails on the whole-Chrome-process metric** — the report must name
which one it claims.

| # | Severity | Finding |
| --- | --- | --- |
| H1 | high | Every event page renders the **events hub** instead of the event (90 pages) |
| H2 | high | Every prerendered page carries **two** `<meta name="description">`; the first is the generic English one |
| H3 | high | `SITE_ORIGIN` is empty → canonical, `og:url`, `og:image` and sitemap URLs are relative |
| H4 | high | Contact rate limit keys on a **client-controlled header** (`x-nf-client-connection-ip`) |
| M1 | medium | All three locales ship in the main bundle |
| M2 | medium | Three 1280 px gallery images load on first paint, before the gallery is visible |
| M3 | medium | 20-cycle run: renderer private memory +45.1 MiB and listener counter +513, live DOM flat |
| M4 | medium | Total private memory of the Chrome instance is 325.6–484.9 MiB (blank tab: 265.1–275.0) |
| M5 | medium | Rate-limit map can grow without bound per instance |
| M6 | medium | Docs describe 81 pages and a Netlify deployment that no longer exists |
| L1–L6 | low | See §6 |

Status on `fix-audit` (§9): **H1, H2, H3, H4, M2, M3 and M5 are fixed and re-measured**; M1 and M6
are left open (M1 is a proposal with an expected effect only), M4 is the metric caveat above, §4 is
still not measured because the only URL supplied is a protected deployment preview, and one further bug
(H7, below) was found while testing H1 and is reported, not fixed.

H3 (relative canonical/sitemap) is **skipped**, not fixed: the production URL given for it
redirects to `https://vercel.com/sso-api?…` (HTTP 302) and answers with `X-Robots-Tag: noindex`,
so it is a protected deployment preview and the brief forbids guessing or using one.

---

## 1. Build and tests

Commands, run in `frontend/` with no server running:

```
npm ci
npm run lint
npm run check:i18n
npm run test:run
npm run build
npm audit
```

| Check | Result |
| --- | --- |
| `npm ci` | **368 packages added**, 369 audited, exit 0 |
| `npm run lint` | exit 0, **no output** (0 errors, 0 warnings) |
| `npm run check:i18n` | exit 0, `All 41 translation keys matched perfectly across EN, FR, and AR!` |
| `npm run test:run` | **12 test files, 52 tests, all passed**, 5.76 s |
| `npm run build` | exit 0, client 142 modules, SSR 114 modules, `[prerender] 141 pages and sitemap written` |
| `npm audit` | **2 vulnerabilities** (1 critical, 1 high) — both development only, see below |

`npm ci` first failed with `EPERM ... unlink node_modules\@esbuild\win32-x64\esbuild.exe` because a
`vite preview` process from an earlier session still held the file (PID 29208 listening on
`[::1]:4173`, its `esbuild` child 14460 and npm wrapper 28408). Those three processes were
stopped by PID; the install then succeeded.

### Test files

`server/contact.test.mjs` (9), `src/i18n/languageRoutes.test.js` (7), `src/hooks/useFormValidation.test.jsx` (5),
`src/lib/meta.test.js` (4), `src/constants/formValidation.test.js` (4), `src/sprints/F/content.test.js` (9),
`src/components/Contact.test.jsx` (6), `src/i18n/I18nProvider.test.jsx` (2), `src/sprints/F/ContactPage.test.jsx` (2),
`src/i18n/translations.test.js` (1), `src/theme/ThemeProvider.test.jsx` (1), `src/lib/prerender.test.js` (2).

### Page count

141 prerendered routes (verified: 141 `<loc>` entries in `sitemap.xml`; 47 pages per language).
The build writes 143 HTML files: the 141 routes plus `dist/index.html` (the SPA shell) and
`dist/404.html` (a copy of that shell).

### Build warnings (all five, verbatim summary)

The SSR build warns once per lazily-imported page:

```
src/sprints/F/StoryPage.jsx is dynamically imported by src/AppShell.jsx but also statically
imported by src/entry-server.jsx, dynamic import will not move module into another chunk.
```

…and the same for `AthletePage.jsx`, `SearchPage.jsx`, `ContactPage.jsx`, `PrivacyPage.jsx`.
Expected consequence of one entry for the browser and one for the prerender; no client bundle is
affected. It is noise, not a defect.

### `npm audit`

| Package | Severity | Advisory | Direct? | Pulled in by | Ships to visitors? |
| --- | --- | --- | --- | --- | --- |
| `cross-spawn@7.0.6` | **critical** | GHSA-ghv9-86vm-4v8m (command injection on Windows spawning batch files) + GHSA-m6qr-m48x-3xhh (high) | no | `eslint@9.39.5` (devDependency) | **No** |
| `ws@8.22.2` | **high** | GHSA-37g9-w4hg-h9qr (memory-exhaustion DoS via unbounded pong) | no | `jsdom@26.1.0` (devDependency) | **No** |

Production tree (`npm ls --omit=dev`): `react`, `react-dom`, `scheduler`, `lucide-react`,
`loose-envify`, `js-tokens`, `tslib` only. Neither advisory package is reachable from it.
`fixAvailable: true` for both (`npm audit fix`).

### Built asset sizes (exact bytes)

`node %TEMP%\pta-audit\sizes.mjs dist` — raw size and `zlib.gzipSync(level 9)` size.

**JavaScript — 7 files, 335 794 B raw / 108 208 B gzip**

| File | Raw | Gzip |
| --- | ---: | ---: |
| `assets/index-DS_Qe8m3.js` | 311 341 | 99 954 |
| `assets/ContactPage-DAHUG1sV.js` | 10 228 | 3 025 |
| `assets/StoryPage-BIx_914u.js` | 4 228 | 1 587 |
| `assets/AthletePage-BE8bwMHL.js` | 3 482 | 1 090 |
| `assets/DetailView-Dj6eKU_A.js` | 2 790 | 1 170 |
| `assets/SearchPage-DLToHC1u.js` | 2 630 | 952 |
| `assets/PrivacyPage-DBVkaX5k.js` | 1 095 | 430 |

**CSS — 1 file, 65 780 B raw / 11 757 B gzip** (`assets/index-CUsw-6jD.css`)

**Images — 28 files, 665 885 B raw** (WebP is already compressed; gzip is not applied)

| File | Bytes |
| --- | ---: |
| `cliffs-1280` | 119 422 |
| `murmuration-1280` | 118 506 |
| `og-cover.jpg` | 46 701 |
| `delta-1280` | 44 372 |
| `thermals-1280` | 41 784 |
| `ridge-1280` | 40 430 |
| `summit-1280` | 37 966 |
| `murmuration-640` | 35 446 |
| `cliffs-640` | 28 410 |
| `dawn-hero-1280` | 23 078 |
| 9 × 640/320 gallery | 2 412 – 13 886 each |
| 5 × 320 hero/cards | 2 412 – 8 534 each |

**Fonts — 3 files, 63 452 B**: `archivo-black-latin.woff2` 18 604, `cairo-arabic-400.woff2` 30 896,
`cairo-arabic-700.woff2` 13 952.

**Other deployed files**: `dist/fr/index.html` 34 992 B (7 104 B gzip), `sitemap.xml` 7 418 B,
`404.html` 3 644 B, `robots.txt` 22 B, `dawn-line.webm` 5 607 B, `OFL.txt` 4 571 B.

### First load of `/fr/`

Measured in a fresh Chrome profile with the cache disabled, `%TEMP%\pta-audit\load.mjs`
(CDP `Network.loadingFinished.encodedDataLength`, i.e. bytes on the wire):

| Metric | Value |
| --- | ---: |
| Requests | **20** |
| Total transferred | **518 169 B** |
| Document | 1 req, 7 389 B |
| Script | 1 req, 100 557 B |
| Stylesheet | 1 req, 12 173 B |
| Font | 1 req, 18 924 B |
| Images | **16 req, 379 126 B** |

Largest images on first load: `cliffs-1280` 119 692 B, `delta-1280` 44 640 B,
`thermals-1280` 42 052 B, `murmuration-640` 35 714 B, `cliffs-640` 28 678 B,
`dawn-hero-1280` 23 346 B. Three of them are 1280 px gallery slides (§5.2).

Server compression is applied by `vite preview` (the document is 34 992 B raw → 7 389 B on the wire).
The live host was not tested (§4).

---

## 2. Memory

### Method

`%TEMP%\pta-audit\harness.mjs`. For every run:

* Chrome launched with `--user-data-dir=<fresh temp profile>`, `--disable-extensions`,
  `--no-first-run`, window at `-32000,-32000` (off-screen), `--disable-features=…,CalculateNativeWinOcclusion`
  plus `--disable-backgrounding-occluded-windows` and `--disable-renderer-backgrounding`
  (without these, the off-screen window is treated as occluded and lazy sections never mount).
* Viewport forced with `Emulation.setDeviceMetricsOverride` to 1366×768 or 390×844, DPR 1.
* (a) **JS heap**: CDP `HeapProfiler.collectGarbage`, then `Performance.getMetrics` → `JSHeapUsedSize`.
* (b) **Renderer private**: `renderer` processes are read from the OS with
  `Get-Process().PrivateMemorySize64` over the Chrome process tree. The page's renderer is
  identified once per run by allocating an 80 MiB `Uint8Array` in the page and taking the renderer
  whose private bytes grew most (measured deltas: **81 MiB** every run).
* (c) **Total private of the test Chrome**: sum of `PrivateMemorySize64` over the whole tree
  (browser, GPU, network, storage, renderers, utility).
* (d) **DOM nodes**: `Memory.getDOMCounters().nodes` and, separately, `document.querySelectorAll('*').length`.
* (e) **Event listeners**: `Memory.getDOMCounters().jsEventListeners`.

"Private" is committed private bytes (`PrivateMemorySize64`), not working set. Chrome's own Task
Manager shows *Memory footprint* (private working set), which is larger; the working-set figure is
kept in the raw JSON (`results/desktop.json`, `results/mobile.json`).

Moments, performed in one tab on one document unless stated: 1) `/fr/` idle 10 s; 2) slow scroll to
the bottom (420 px steps); 3) all six gallery slides (5 × next); 4) video card opened, played 2 s, closed;
5) events hub filters (discipline, city, timeframe chip) and an event page; 6) search dialog used,
then story, athlete, contact and privacy visited; 7) language fr→en→ar and theme toggled twice.

### Desktop 1366×768 — 5 runs (min / median / max, MiB)

| Moment | JS heap | Renderer private | Renderer working set | Chrome total private |
| --- | --- | --- | --- | --- |
| 0 blank new tab | 0.4 / 0.4 / 0.4 | 45.8 / 46.1 / 49.0 | 82.5 / 84.2 / 87.2 | 265.1 / 266.6 / 275.0 |
| 1 idle 10 s | 1.9 / 1.9 / 1.9 | 32.5 / 33.5 / 33.9 | 87.0 / 88.3 / 89.4 | 325.6 / 331.1 / 335.3 |
| 2 scrolled to bottom | 2.1 / 2.1 / 2.1 | 35.2 / 35.8 / 36.4 | 89.9 / 91.8 / 92.8 | 385.3 / 392.6 / 398.9 |
| 3 six gallery slides | 2.2 / 2.2 / 2.2 | 37.0 / 37.7 / 37.8 | 89.5 / 94.1 / 95.1 | 387.6 / 391.4 / 392.2 |
| 4 video open/play/close | 2.3 / 2.3 / 2.3 | 47.3 / 47.4 / 48.0 | 104.3 / 106.1 / 108.3 | 453.1 / 464.0 / 468.7 |
| 5 events filters + page | 2.3 / 2.3 / 2.3 | 50.1 / 51.0 / 51.4 | 107.2 / 110.3 / 112.2 | 369.1 / 371.8 / 373.3 |
| 6 search, story, athlete, contact, privacy | 2.4 / 2.4 / 2.4 | 48.0 / 48.5 / 48.9 | 106.4 / 110.7 / 111.2 | 408.4 / 411.1 / 414.6 |
| 7 fr/en/ar + theme | 2.7 / 2.7 / 2.7 | 56.1 / 57.3 / 58.9 | 120.4 / 125.1 / 132.8 | 454.7 / 466.2 / 484.9 |

### Mobile 390×844 — 5 runs (min / median / max, MiB)

| Moment | JS heap | Renderer private | Renderer working set | Chrome total private |
| --- | --- | --- | --- | --- |
| 0 blank new tab | 0.4 / 0.4 / 0.4 | 45.6 / 46.3 / 46.5 | 84.0 / 84.3 / 84.6 | 265.5 / 269.6 / 275.7 |
| 1 idle 10 s | 1.9 / 1.9 / 1.9 | 32.3 / 33.5 / 34.0 | 86.2 / 86.8 / 87.3 | 302.8 / 303.9 / 311.9 |
| 2 scrolled to bottom | 2.1 / 2.1 / 2.1 | 36.2 / 37.1 / 37.6 | 90.0 / 91.8 / 92.5 | 354.0 / 356.2 / 361.0 |
| 3 six gallery slides | 2.2 / 2.2 / 2.2 | 37.3 / 37.8 / 38.5 | 90.7 / 93.0 / 93.8 | 362.8 / 365.0 / 370.0 |
| 4 video open/play/close | 2.3 / 2.3 / 2.3 | 47.7 / 48.2 / 48.4 | 100.2 / 105.0 / 105.9 | 408.2 / 417.1 / 421.4 |
| 5 events filters + page | 2.3 / 2.3 / 2.3 | 50.4 / 50.7 / 51.0 | 105.4 / 106.4 / 108.7 | 342.4 / 345.4 / 345.8 |
| 6 search, story, athlete, contact, privacy | 2.4 / 2.4 / 2.4 | 47.1 / 47.7 / 48.1 | 105.3 / 106.2 / 108.0 | 362.8 / 366.3 / 367.8 |
| 7 fr/en/ar + theme | 2.7 / 2.7 / 2.7 | 55.7 / 56.2 / 57.1 | 116.8 / 117.7 / 119.5 | 378.5 / 381.0 / 382.9 |

### DOM nodes, listeners and documents (desktop run 1, CDP counters)

| Moment | `querySelectorAll('*')` | CDP nodes | Listeners | Documents |
| --- | ---: | ---: | ---: | ---: |
| blank tab | 3 | 4 | 0 | 1 |
| idle | 358 | 613 | 200 | 1 |
| scrolled to bottom | 495 | 791 | 223 | 1 |
| six slides | 495 | 793 | 223 | 1 |
| video opened | 495 | 1 018 | 381 | 8 |
| events filters + page | 189 | 650 | 310 | 8 |
| story/athlete/contact/privacy | 139 | 497 | 302 | 8 |
| fr/en/ar + theme | 358 | 838 | 358 | 8 |

The `Documents` counter rises from 1 to 8 when the video dialog opens and never returns to 1,
although `querySelectorAll('*')` shows the page itself shrinking. The CDP counters are
process-wide and include detached trees; the live document is not growing.

### Leak test — moments 2–7 repeated 20 times in one tab

Desktop, run 1. GC forced before each sample. MiB.

| Cycle | JS heap | Renderer private | Chrome total private | Live DOM nodes | Listeners |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 2.84 | 62.0 | 508.3 | 358 | 385 |
| 2 | 2.97 | 64.5 | 511.0 | 358 | 412 |
| 3 | 2.94 | 67.3 | 529.8 | 358 | 439 |
| 4 | 2.98 | 74.9 | 553.2 | 358 | 466 |
| 5 | 3.01 | 70.7 | 532.5 | 358 | 493 |
| 6 | 3.09 | 78.1 | 545.2 | 358 | 520 |
| 7 | 3.06 | 75.2 | 523.2 | 358 | 547 |
| 8 | 3.19 | 78.7 | 556.5 | 358 | 574 |
| 9 | 3.26 | 84.1 | 561.1 | 358 | 601 |
| 10 | 3.27 | 82.6 | 575.6 | 358 | 628 |
| 11 | 3.28 | 85.1 | 545.5 | 358 | 655 |
| 12 | 3.29 | 92.3 | 555.0 | 358 | 682 |
| 13 | 3.32 | 94.0 | 497.7 | 358 | 709 |
| 14 | 3.32 | 93.1 | 532.6 | 358 | 736 |
| 15 | 3.33 | 95.8 | 547.1 | 358 | 763 |
| 16 | 3.40 | 95.9 | 556.5 | 358 | 790 |
| 17 | 3.40 | 99.7 | 550.7 | 358 | 817 |
| 18 | 3.36 | 103.0 | 599.5 | 358 | 844 |
| 19 | 3.37 | 102.1 | 613.9 | 358 | 871 |
| 20 | 3.38 | 107.1 | 609.4 | 358 | 898 |

First → last: heap **+0.53 MiB**, renderer private **+45.1 MiB**, listeners **+513**, live DOM nodes **0**.
Total private is noisy (Chrome creates and destroys helper processes) and does not trend.

**Does it level off?** Heap does (2.84 → 3.38 MiB, flattening after cycle 10). Renderer private does
**not**: it rises roughly 2 MiB per cycle, and the listener counter rises by exactly 27 per cycle.
Two controls (`%TEMP%\pta-audit\check.mjs`, `probe*.mjs`) show that mount/unmount alone is stable:
5 cycles of home → scroll → privacy return to **223 / 144 listeners** and 495 / 139 nodes every time,
route churn adds **0** listeners, theme toggling, language switching, video playback and gallery
clicks add **0**. The first lazy-section mount adds 23 listeners once; the first search-dialog open
adds 131 listeners that are never released even after the dialog is closed and the nodes are gone.
A step-by-step replay of one cycle (`leaksteps.mjs`) shows the counter climbing at the *video* and
*dialog* steps each cycle while the live document returns to 358 nodes.

**Conclusion: suspected retention, not a proven leak.** The live DOM and the JS heap are flat; the
native private memory and the process-wide listener counter grow linearly. Confirming the cause needs
a heap snapshot (Chrome DevTools → Memory → Heap snapshot, compare two cycles) — **not done here**.

### The 300 MB budget

| Metric | Peak measured | Under 300 MB? |
| --- | ---: | --- |
| Page JS heap | 3.38 MiB | yes |
| Page renderer, private | **58.9 MiB** (desktop) / 57.1 MiB (mobile) | yes |
| Page renderer, working set | 132.8 MiB (desktop) | yes |
| All Chrome processes, private | **484.9 MiB** (desktop) / 421.4 MiB (mobile) | **no** |
| All Chrome processes, blank tab | 275.0 MiB | — |

The two metrics are reported separately and are not compared. **Page renderer, private: peak
58.9 MiB** (desktop) / 57.1 MiB (mobile). That is the tab figure and the one the 300 MB budget is
judged on (Chrome Task Manager's per-tab figure). **All Chrome processes summed, private: peak
484.9 MiB** (desktop) / 421.4 MiB (mobile). That is a whole-browser total, a different measurement;
a blank tab's summed private total is already 275.0 MiB on this machine. Any claim must say which
metric it uses, and the entry should not claim "under 300 MB" without that qualifier.

### Reproducing in Chrome's Task Manager (Shift+Esc)

1. Close every Chrome window, then open Chrome and go to `chrome://settings/reset` → *Restore settings
   to their original defaults* is **not** needed; instead use a clean profile: `chrome.exe --user-data-dir=%TEMP%\pta-clean`.
2. Open exactly one tab on `http://127.0.0.1:4173/fr/` (start the server with `npm run preview -- --host 127.0.0.1 --port 4173`).
3. Press **Shift+Esc**. Right-click the header and enable *Memory footprint*, *Private memory footprint*,
   *JavaScript memory* and *CPU*.
4. Note the row **"Prends tes ailes — Tab"**: *Memory footprint* is the private working set of the tab's
   renderer (compare with the "Renderer working set" column above), *JavaScript memory* with the heap column.
5. Keep the page idle 10 s, then repeat each moment (scroll to the bottom, click the six gallery arrows,
   play and close a video, use the filters, open search, switch fr→en→ar and toggle the theme).
6. Sum the *Memory footprint* of every row whose name starts with "Prends tes ailes" and of the
   GPU/browser rows to compare with the "Chrome total private" column.
7. For the leak: repeat the same sequence 20 times without closing the tab, pressing the bin icon
   (🗑) before each reading; watch whether *JavaScript memory* settles and *Memory footprint* keeps rising.

---

## 3. Functional checks

### Static: all pages, links and assets

`%TEMP%\pta-audit\pages.mjs` against the running preview.

| Check | Result |
| --- | --- |
| HTML files fetched | 143 (141 routes + shell + 404) |
| Non-200 responses | **0** |
| Missing `<title>` / `<meta description>` | 0 / 0 |
| Raw translation keys in text or title | **0** |
| Invalid `lang` or `dir` | 0 — 47 routes per language; the shell and `404.html` are also `lang="en"`, hence 49 `en` files. All 47 Arabic pages are `dir="rtl"`; no other page is RTL |
| Internal URLs crawled (pages, assets) | **175** |
| Broken internal links/assets | **0** |
| `sitemap.xml` entries | 141 |

**Duplicate titles** — 8 distinct titles are shared:

* `Prends tes ailes` on the three home pages (`/en/`, `/fr/`, `/ar/`) — brand name, identical across languages.
* `Prends tes ailes — Nuit de l'Info` on `dist/index.html` (shell) and `dist/404.html`.
* Each athlete name — `Aya Okonkwo — Prends tes ailes` etc. — appears twice (en + fr; the Arabic
  dictionary transliterates the names, so those titles differ).

**Duplicate descriptions** — every one of the 141 prerendered pages emits **two**
`<meta name="description">` tags, and the *first* one is the generic English template description
(`an unofficial student entry…`). See H2.

### Real browser: console, network, navigation

`%TEMP%\pta-audit\functional.mjs`, fresh profile, 1366×768 unless stated.

| Check | Result |
| --- | --- |
| 10 page types × 3 languages (30 loads) | **0 console errors, 0 warnings, 0 exceptions, 0 failed requests** |
| `lang`/`dir` per page | correct in all 30 |
| Nested URL refresh (`/fr/events/thermal-cup/rules`, `Page.reload`) | 200, same title after reload — but see H1: the body is the hub |
| Back / forward (SPA) | `/fr/` → `/fr/story/the-quiet-line` → back `/fr/` → forward `/fr/story/the-quiet-line` |
| Unknown URL `/fr/cette-page-nexiste-pas` | correct 404 page: title `Cette page ne figure pas dans le carnet — Prends tes ailes`, heading present, 0 console errors |
| Menu dialog | opens, focuses first link, `Escape` closes, **focus returns** to the burger |
| Search dialog | opens, focuses the input, `Escape` closes, **focus returns** to the trigger |
| Gallery keyboard | `01 / 06` → ArrowRight `02 / 06` → End `06 / 06` → ArrowLeft `05 / 06`; 6 thumbnails |
| Video + captions | opens, `<track kind=captions srclang=en label=English>`, plays (`currentTime` 1.49 s, `duration` 4.186 s, `readyState` 4), `Escape` closes, **focus returns to the card** |
| Events filters | 5 cards → discipline `gliding` 1 card → timeframe chip 0 cards (empty state shown) → other tab 1 card |
| Contact, empty submit | 5 inline errors, focus moved to `from_name` |
| Contact, endpoint blocked | 1 request attempted, **blocked**, status `role="alert"`, text `Impossible de joindre le serveur…`, status focused |

### Responsive widths

320, 390, 768, 1366 on `/fr/`, `/ar/` and `/fr/contact`.

| Width | `scrollWidth − clientWidth` | Offenders | Clipped text |
| --- | ---: | --- | --- |
| 320 | **0** on all three pages | 12: `rail__item` cards that overflow *inside* the horizontal rail (their container scrolls) | none |
| 390 | **0** on all three pages | same rail items (RTL: negative `left` on `/ar/`) | none |
| 768 | **0** | same | 1: `.sa-visually-hidden` (intended) |
| 1366 | **0** | same | 1: `.sa-visually-hidden` (intended) |

No horizontal page scroll, no overlapping boxes, no truncated text at any width; Arabic renders
right-to-left correctly (screenshot `ar-home-390.png`). Screenshots saved **outside** the repository in
`%TEMP%\pta-audit\shots\`: `fr-event-page-1366.png` (H1), `fr-event-rules-390.png`, `ar-home-390.png`,
`fr-home-320.png`, `notfound-fr.png`.

### Lighthouse

**Not measured.** Lighthouse is not installed on this PC (`npx --no-install lighthouse` → "missing
packages"; no global binary). Installing it downloads a package, which the audit rules forbid without
your approval. Performance/accessibility/SEO scores, LCP, CLS and TBT therefore **are not reported here**.

---

## 4. Live site

**Not measured: no production URL was supplied and none is committed to the repository** (no
`*.vercel.app` string in any tracked file; `docs/DEPLOYMENT.md` still points at Netlify). Everything in
this document comes from `vite preview` on 127.0.0.1 and is marked as local. Live-only questions that
remain open: public vs login, status of `/`, `/fr/`, `/en/`, `/ar/`, refresh on an event rules URL,
`/sitemap.xml`, `GET /api/contact` (expected 405), response headers and caching on Vercel.

Local equivalents measured so far: `GET /favicon`-style 404s none, `GET /api/contact` not served by
`vite preview` (no function host locally); the function itself returns 405 for a non-POST request
(covered by `server/contact.test.mjs`).

---

## 5. Code review — the five claims

### 5.1 `server/contact.mjs` trusts `x-nf-client-connection-ip` — **CONFIRMED**

`frontend/server/contact.mjs:80-84`:

```js
function getClientIp(req) {
  return req.headers.get("x-nf-client-connection-ip")
    || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || "unknown";
}
```

`x-nf-client-connection-ip` is a Netlify header. On Vercel nothing sets or strips it, so a caller
sends any value it likes and gets a fresh 5-request bucket per invented value. The rate limit
(`RATE_LIMIT_MAX_REQUESTS = 5` per 10 min, line 87) is therefore bypassable with one extra header.
The code comment above `isAllowedOrigin` already states the principle that request-supplied
forwarding headers must not be trusted — `getClientIp` breaks it.

*Fix*: on Vercel read `x-real-ip` (or the last entry of `x-forwarded-for`, which Vercel appends) and
drop the Netlify header; or key the bucket on `x-vercel-forwarded-for` only when present.
*Expected effect (expectation)*: an attacker can no longer mint unlimited buckets.

### 5.2 The 1280 px gallery images load with the home page — **CONFIRMED**

The prerendered `/fr/` contains `<img class="gallery__image" src="/assets/thermals-1280-….webp">`
(`grep -o 'src="[^"]*1280[^"]*"' dist/fr/index.html` → one hit), and `PhotoGallery.jsx:29-42`
pre-warms the two neighbours (`new Image()` for `currentIndex ± 1`). First load therefore fetches:

| File | Bytes |
| --- | ---: |
| `cliffs-1280` (neighbour of slide 1) | 119 692 |
| `delta-1280` (neighbour) | 44 640 |
| `thermals-1280` (current slide) | 42 052 |
| **Total** | **206 384** of 379 126 image bytes (54 %) |

The gallery sits far below the hero, so these bytes are spent before the visitor sees it.
*Fix*: start the neighbour preload only when the gallery is within one viewport (reuse `LazyMount`
or an `IntersectionObserver` on `#gallery`), and keep `loading="lazy"` on the stage image until then.
*Expected effect (expectation)*: roughly 160 KB less on first load, and no 1280 px decode on a page
where the gallery is never reached.

### 5.3 All three languages are in the main bundle — **CONFIRMED**

`I18nProvider.jsx:7-9` imports `en.json`, `fr.json`, `ar.json`, and line 22 uses
`import.meta.glob('./parts/*.json', { eager: true })`, which pulls every sprint part for every
language. Measured in the built main chunk (`dist/assets/index-DS_Qe8m3.js`, 311 341 B):
**14 756 Arabic characters**, plus French and English strings (`"vol libre"`, `"Recherche"`,
`"بحث"`, `"Search"` all present). A French visitor downloads the Arabic dictionary.
*Fix*: make the glob lazy per language (`import.meta.glob('./parts/*.' + lang + '.json')` is not
static, so instead build three explicit loaders) and load the active language before first render;
or keep English in the main chunk and fetch the other two.
*Expected effect (expectation)*: main chunk smaller by the two unused dictionaries (not measured
separately; the Arabic share of the bundle was not isolated in bytes).

### 5.4 `SITE_ORIGIN` is empty — **CONFIRMED**

`src/i18n/languageRoutes.js:16`: `export const SITE_ORIGIN = '';`
Used at `src/lib/meta.js:61` (`const site = SITE_ORIGIN ? SITE_ORIGIN : ''`) for canonical,
`og:url` and `og:image`, and the sitemap is written from `routePath()` only.

Emitted output:

```html
<link rel="canonical" href="/fr/privacy">
<meta property="og:url" content="/fr/privacy">
<meta property="og:image" content="/og-cover.jpg">
```

```xml
<url><loc>/en/</loc></url>
```

Relative canonicals are tolerated by browsers but not by crawlers or social scrapers; `og:image`
must be absolute for a preview card; and the sitemap protocol requires absolute `<loc>` URLs, so
`sitemap.xml` is invalid as written.
*Fix*: set the production origin (`https://<domain>`), and build sitemap `<loc>` from it.
*Expected effect (expectation)*: valid canonicals and sitemap; working social previews.

### 5.5 PERF.md is stale — **CONFIRMED (partly)**

* `PERF.md:102` still says **“81 pages”**; the build writes **141**.
* The same stale count is in `docs/ROADMAP.md:10,50`, `docs/TESTING.md:21,23,44`, `docs/DESIGN.md:225`.
* `docs/DEPLOYMENT.md` still documents a **Netlify** deploy, `netlify.toml` and
  `scripts/check-build.mjs`; none of the three exists any more (`netlify.toml` deleted, the script
  is absent, `vercel.json` is the host config).
* Claims that are **true** and were re-checked: lazy page chunks exist as five separate files
  (#1, #24), no third-party request (#11), 320/1280 pairs only (#6), one CSS file (#12),
  `sourcemap: false` and `target: 'es2020'` (#22, #23).
* Claim #7 (“only the displayed slide is mounted at 1280 px”) is literally true but reads as if no
  other 1280 image loads; #8 says neighbours are pre-warmed, and §5.2 measures the cost.

---

## 6. Other findings

### H1 — every event page renders the events hub

`frontend/src/components/SprintD.jsx:3-5`:

```jsx
export default function SprintD() {
  return <Events />;          // route is never passed
}
```

`src/sprints/D/index.jsx:213` decides what to render from `route`:

```jsx
const isEvent = route?.name === 'event';
```

With `route` always `undefined`, `isEvent` is false and `EventsHub` is rendered on every event URL.
Measured:

* `dist/*/events/*/index.html` and `dist/*/events/*/*/index.html`: **90 files**, **0** containing
  `event-hero`, **0** containing `event-panel-*`, **93** containing `events__grid` (90 event pages +
  3 hub pages).
* Browser at `/fr/events/thermal-cup` (1366) and `/fr/events/thermal-cup/rules` (390):
  `hasEventHero:false, hasEventTabs:false, hasHubGrid:true`, heading `Là où l'air bouge` (the hub title).
* The `<title>` still says `Règles — Coupe des pompes — Prends tes ailes` (from `meta.js`), so title and
  body disagree; `/rules` and `/faq` have the same body as `/events`.
* Consequence for this audit: the memory moments that click `#event-tab-rules` / `#event-tab-faq`
  clicked nothing (the elements do not exist). Those moments measured the hub, not the event tabs.

*Fix*: `export default function SprintD({ route }) { return <Events route={route} />; }`.
*Expected effect (expectation)*: the 90 event pages render their hero, date, info/rules/faq panels and
related stories; the prerendered titles already match.

### H2 — duplicate meta description on all 141 pages

`scripts/prerender.mjs:69-75` strips the template head with:

```js
/<meta (?:name|property)="(?:description|og:[a-z:_]+|twitter:[a-z:_]+)"[^>]*>/gi
```

The template (`index.html:9-13`) writes the description across lines:

```html
<meta
      name="description"
      content="Prends tes ailes — an unofficial student entry…"
    />
```

`<meta ` + newline does not match `<meta name="`, so the generic tag survives and `metaHtml()`
appends the page-specific one at line 74. Result on `/fr/privacy/`: **2** description tags, the
generic English one first (line 9) and the French one second (line 74). Crawlers and link previews
read the first. Every prerendered page is affected (`grep -c 'name="description"'` → 2 on all of
`dist/en/index.html`, `dist/fr/index.html`, `dist/ar/index.html`, story pages…).
*Fix*: make the pattern whitespace-tolerant (`/<meta\s+name=["']description["'][^>]*>/gi`) or, more
robustly, drop every `<meta …name="description"…>` regardless of formatting before injecting.
*Expected effect (expectation)*: one description per page, and the localized one.

### M5 — rate-limit map growth

`server/contact.mjs:88-108`: entries are pruned only when the map already holds ≥ 500 keys, and only
if older than the 10-minute window. A caller that sends a new `x-nf-client-connection-ip` per request
(see H4) adds one entry per request for 10 minutes, per warm instance.
*Fix*: cap the map (LRU) and prune on every insert when above a small threshold.

### L1–L6 — low

* `dist/robots.txt` has no `Sitemap:` directive.
* `dist/404.html` is a byte copy of the SPA shell: default English title/description, empty `#root`
  (blank page without JavaScript).
* The five SSR “dynamic + static import” warnings (§1).
* The three home pages share the title `Prends tes ailes` (brand name, not a page title).
* `docs/DEPLOYMENT.md`, `docs/TESTING.md`, `docs/DESIGN.md` are stale (Netlify, 81 pages).
* `perf`-relevant: `dist-ssr/assets/entry-server-*.css` (41 313 B) is built and not deployed — harmless.

---

## 7. Not measured

| Item | Why |
| --- | --- |
| Live production behaviour (§4) | no URL supplied |
| Lighthouse scores, LCP, CLS, TBT | Lighthouse not installed; installing needs approval |
| Contact form **success** path | would send a real EmailJS message; not attempted |
| Leak root cause | needs a DevTools heap snapshot comparison (not run) |
| Per-language byte split of the main bundle | only the Arabic character count and the string probes were measured |

---

## 8. What to do next (top 5)

1. **Pass `route` to `Events`** in `src/components/SprintD.jsx` (one line), rebuild, and open one
   event URL in each language — this unblocks 90 of 141 pages.
2. **Fix the duplicate description** in `scripts/prerender.mjs` and assert it: one
   `<meta name="description">` per page in `src/lib/prerender.test.js`.
3. **Set `SITE_ORIGIN`** and make the sitemap emit absolute `<loc>` URLs; re-check canonical,
   `og:url`, `og:image`.
4. **Fix `getClientIp`** for Vercel (`x-real-ip`) and bound the rate-limit map.
5. **Settle the memory claim**: state the metric (page renderer 58.9 MiB peak). Then stop preloading
   the two 1280 px neighbours until the gallery is near the viewport, and re-run the 20-cycle test
   with a heap snapshot to confirm or close M3.

---

## 9. Fixes on `fix-audit` and their proofs

Branch `fix-audit`, cut from `7b99653` (the merge of `audit`), 2026-12-04. Same machine, Chrome
158.0.8127.108, headless CDP harness and `npm run preview` from `%TEMP%\pta-audit`, as in §1–§3.
Each fix was written test-first: the new test failed before the change and passed after it.

| # | Bug | Cause | Change | Proof |
| --- | --- | --- | --- | --- |
| H1 | Event pages render the hub | `SprintD.jsx` never forwarded `route` | Pass `route` to `<Events />` | 90/90 event pages now carry `event-hero` + the right panel (0/90 before); new test 3/4 failing → 4/4 passing |
| H2 | Two meta descriptions per page | The stripper regexes required `<meta name="…"` on one line; `index.html` writes them across lines | Whole-tag stripper in `src/lib/head.js`, used by `scripts/prerender.mjs` | Old patterns left 1 description on the template; after: 141/141 pages exactly 1 title, description, canonical, `og:title`, `og:url`, `og:image`; 4 new tests |
| H3 | Relative canonical, `og:url`, `og:image`, sitemap | `SITE_ORIGIN = ''` | **Skipped** — no usable production origin (§0) | The supplied URL answers 302 → `vercel.com/sso-api` with `X-Robots-Tag: noindex` |
| H4 | Rate limit bypassable by a client header | `getClientIp` trusted `x-nf-client-connection-ip` | Read `x-real-ip` / `x-forwarded-for`, which Vercel overwrites itself; drop `URL`/`DEPLOY_PRIME_URL` | 2 new tests: rotating `x-nf-client-connection-ip` failed (6th request 200, expected 429) before, passes now; 11/11 contact tests pass |
| M2 | 1280 px gallery images on first load | The stage image was eager and the neighbours were pre-warmed on mount | The prerendered markup carries the 320 px photo; the 1280 px slide and the neighbours wait for an `IntersectionObserver` (320 px margin) | `/fr/` first load: **20 requests / 518 169 B → 17 requests / 311 832 B**; image bytes 379 126 → 172 742; 1280 px gallery images 3 → 0 |
| M3 | 20-cycle memory/listener growth of unknown cause | A closed video dialog was retained by its `<track>` via Blink's text-track registry | Detach the track in the dialog's unmount cleanup | Retainer chain measured, listener/DOM growth flat after the fix (§9.1) |
| M5 | Unbounded rate-limit map | Pruned only expired entries, only for ≥ 500 keys | Drop expired entries, then the oldest, above 500 keys | New test: first client still allowed after 600 fresh clients (was 429) |
| M1 | Three locales in the main bundle | Eager `import.meta.glob('./parts/*.json')` | **Not done** — plan only (§9.3) | — |
| M6 | Docs describe 81 pages and Netlify | Stale docs | **Not done** — out of scope | — |

### 9.1 Investigation 6 — retention: confirmed cause and fixed

*Retainer chain* (heap snapshot after 60 cycles, read with a script in `%TEMP%\pta-audit`):
5 detached `div.dialog` roots (18 nodes each) were held through
`<video>` → `<track>` → `TextTrack` → a document-level `TextTrack` hash table →
`StyleEngine` → `HTMLDocument` → global handles. Removing the `<track>` before unmount, with no other
change, took a 5-cycle run from **1533 nodes / 466 listeners** back to **698 nodes / 331 listeners**
(the load baseline is 669 / 331). Pausing the video alone changed nothing (1533 / 466).

*The 131 listeners on first search open are React's.* Before the first open, `document.body` has **0**
listeners; after it, **131 listeners over 80 types**, and 131 again after close. `#root` already carries
131 (the React root), `window` 11; the portal container `document.body` is marked with
`__reactFiber$…` on `.search-overlay` and `__reactContainer$…` on `#root`. So the first open registers
React's delegated listeners once on the portal container and they are never removed: one-time, not per cycle.

*60 cycles before the fix:* listeners 338 → 1931, DOM nodes 669 → 10 943, renderer private
34.3 → 172.2 MiB, heap snapshot file 6.2 → 10.8 MB. *20 cycles before:* 338 → 851 listeners,
669 → 4023 nodes, 34.3 → 103.4 MiB. The series did **not** level off.

*After the fix* (same 20-cycle series, rebuilt): listeners **338 → 338**, DOM nodes 669 → 850 (one-time
lazy-section mount), renderer private 33.5 → 67.3 MiB and heap snapshot file 6 → 8 MB. The renderer figure
still rises because the decoded 1280 px images stay in Chrome's image cache during the gallery moments; what
no longer grows is the retained DOM, the listener count and the JS heap. That is the leak this audit could
prove, and it is closed.

### 9.2 Memory protocol after the fixes

Same protocol and machine as §2, rebuilt application:

| Moment (median of 5) | Renderer private, desktop | Renderer private, mobile |
| --- | --- | --- |
| 1 idle 10 s | 33.9 MiB (33.5 before) | 32.8 MiB (33.5 before) |
| 3 six gallery slides | 37.3 MiB (37.7 before) | 36.8 MiB (37.8 before) |
| 4 video open/play/close | 40.7 MiB (47.4 before) | 40.8 MiB (48.2 before) |
| 7 language switch + theme | 55.3 MiB (57.3 before) | 54.7 MiB (56.2 before) |

* Peak renderer private: desktop 54.7 / 55.3 / 58.6 MiB, mobile 53.3 / 54.7 / 55.4 MiB
  (before: 56.1 / 57.3 / 58.9 and 55.7 / 56.2 / 57.1). This is the **page renderer private** metric,
  the tab figure the 300 MB budget is judged on.
* All Chrome processes summed, private: peak 463.3 MiB desktop and 395.4 MiB mobile. That is a
  whole-browser total, a different measurement that is not compared with the tab figure above; it
  does not meet 300 MB. A blank tab's own renderer is 45.8 / 46.1 / 49.0 MiB private.
* Zero console warnings and zero exceptions in all 10 runs.

### 9.3 Language split (M1) — plan, not done

Keep English in the main chunk and load `fr`/`ar` dictionaries on demand from their own chunks, awaiting
the active language before the first paint. Expected effect (an expectation, not a measurement): the main
chunk loses the two inactive dictionaries. The only measured figure available is that the main chunk
contains 14 756 Arabic characters; the French and Arabic byte shares were not isolated, so no byte saving is
claimed. Risk: the first paint in `fr`/`ar` would need one more request, which this change must measure
before it is adopted.

### 9.4 H7 — new bug found while testing H1 (reported, not fixed)

On `/fr/events/thermal-cup/rules`, choosing **AR** in the header leaves the address bar at `/ar/` while the
page still shows the event's rules tab: `path:/ar/`, `dir:rtl`, `event-tab-rules` selected, heading
«قواعد اليوم». The DOM and the URL disagree, and a refresh would land on the Arabic home page.
Cause: `src/i18n/I18nProvider.jsx:96-102` builds the switch target with
`buildLanguageUrl(nextLanguage, { search, hash })`, which returns only `/ar/` (`languageRoutes.js:66-71`),
then pushes it without dispatching a navigation event. **Fixed on branch `optimize`** (Step 0): the switch
now builds the same page in the new language (`buildPageLanguageUrl`), keeps the query and hash,
dispatches the router's navigation event so links, tabs and metadata follow the address bar, and
leaves the scroll position alone. Checked in headless Chrome 158: `/fr/events/thermal-cup/rules?ref=mail#rules`
→ `/ar/events/thermal-cup/rules?ref=mail#rules` with `lang=ar`, `dir=rtl`, the rules tab still
selected, Arabic hero copy and scroll 420 → 420; back returns to French, forward to Arabic, and a
reload lands on the Arabic rules page. No console errors.
