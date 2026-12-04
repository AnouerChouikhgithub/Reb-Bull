# Memory proof — page renderer stays under 300 MB

> **LOCAL BUILD, not the live site.**
> Every figure, table and screenshot in this folder comes from a production build served on
> `http://127.0.0.1:4173/`. No live URL was supplied: the request's URL field contained the
> literal placeholder `PASTE_URL_HERE`, so there was nothing to measure on the internet.
> Nothing here is a measurement of a deployed site.

## Verdict

**PASS** on the stated limit — *page renderer private memory, peak ≤ 300,000,000 bytes*.

| Metric (the budget is judged on this one) | Peak | Budget | Result |
| --- | ---: | ---: | --- |
| **Page renderer, private — peak over all samples** | **73,211,904 B (73.2 MB)** | 300,000,000 B | **PASS** (24.4 % of the budget) |

Reported separately, and **not** the budget metric: the summed private memory of **all** Chrome
processes peaked at **572,383,232 B (572.4 MB)** on desktop and **494,342,144 B (494.3 MB)** on
mobile. See [§7](#7-the-all-chrome-number-is-a-different-measurement) — that measurement
**does exceed 300 MB**.

## 1. What was measured

| Item | Value |
| --- | --- |
| Label | **LOCAL BUILD, not the live site** |
| URL measured | `http://127.0.0.1:4173/fr/` (loopback only, `vite preview` of the local production build) |
| Live URL | none supplied — the request contained `PASTE_URL_HERE` |
| Date and time | 2026-12-04, 07:04:57 → 07:17:11 local (UTC+1) = 06:04:57 → 06:17:11 UTC |
| Commit built | `a0a1d07` on branch `step0-fixes` — verified with `git rev-parse --short HEAD` in the tree that was built |
| Commit deployed | **not verifiable** — there is no deployment; nothing was published |
| Chrome | 158.0.8127.108 (the Chrome installed on this machine), throw-away profile, no extensions |
| Machine | Windows 10.0.26300 x64, 11th Gen Intel Core i5-11300H @ 3.10 GHz, 7.8 GB RAM |
| Node / npm | v22.23.3 / 10.9.9 |
| Build | `npm run build` in `frontend/` → exit 0, 141 prerendered pages + sitemap |
| Server | `npm run preview -- --host 127.0.0.1 --port 4173` |
| Harness | `frontend/scripts/measure-memory.mjs` from `origin/step0-fixes`, copied **unmodified** to `%TEMP%\proof-harness\` (outside the repository) and run from there |
| Runs | 3 × desktop 1366×768, 3 × mobile 390×844; each run browses the whole app, then repeats it 20 cycles |
| Raw data | `proof/memory-results.json` (every moment of all six runs, in bytes) |

## 2. Method

The harness launches the local Chrome with a fresh `--user-data-dir` per run,
`--disable-extensions`, `--no-first-run`, an off-screen window and
`--disable-renderer-backgrounding` (otherwise an off-screen window is treated as occluded and
lazy sections never mount). It then drives the page over the DevTools protocol.

Per moment it records three numbers, kept separate on purpose:

1. **JS heap** — `Performance.getMetrics` → `JSHeapUsedSize` after `HeapProfiler.collectGarbage`.
2. **Page renderer, private** — `Get-Process().PrivateMemorySize64` of the renderer that holds the
   page. That renderer is identified once per run by allocating an 80 MiB buffer in the page and
   taking the renderer whose private bytes grew most.
3. **All Chrome processes, private** — the sum of `PrivateMemorySize64` over every process of
   *that run only* (its profile path is in each child's command line, so no other Chrome on the
   machine is counted).

Moments, in this order: `/fr/` idle 10 s → scrolled to the bottom → six gallery slides → video
opened, played, closed → search dialog used → story page → athlete page → event page with all
three tabs (info / rules / faq) → language switched fr→en→ar and theme toggled twice → then
**20 repeat cycles** of the same browsing in the same tab, sampling after each one.

## 3. Results — desktop 1366×768, 3 runs × 29 samples

`MB` = 1,000,000 bytes (decimal), matching the 300,000,000-byte limit.

| Metric | min (B) | median (B) | peak (B) | min (MB) | median (MB) | peak (MB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| JS heap | 1,747,744 | 4,382,364 | 5,093,020 | 1.7 | 4.4 | 5.1 |
| **Page renderer, private** | 33,935,360 | 65,560,576 | **73,211,904** | 33.9 | 65.6 | **73.2** |
| All Chrome processes, private | 348,573,696 | 550,817,792 | 572,383,232 | 348.6 | 550.8 | 572.4 |

## 4. Results — mobile 390×844, 3 runs × 29 samples

| Metric | min (B) | median (B) | peak (B) | min (MB) | median (MB) | peak (MB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| JS heap | 1,747,992 | 4,363,628 | 6,424,360 | 1.7 | 4.4 | 6.4 |
| **Page renderer, private** | 33,304,576 | 59,768,832 | **66,945,024** | 33.3 | 59.8 | **66.9** |
| All Chrome processes, private | 327,069,696 | 421,867,520 | 494,342,144 | 327.1 | 421.9 | 494.3 |

## 5. Per-run peaks (page renderer, private)

| Viewport | Run 1 | Run 2 | Run 3 | Under 300 MB |
| --- | ---: | ---: | ---: | --- |
| Desktop 1366×768 | 71,020,544 B | 72,433,664 B | 73,211,904 B | yes, all three |
| Mobile 390×844 | 66,678,784 B | 66,068,480 B | 66,945,024 B | yes, all three |

Over the 60 cycles per viewport (cycle 1–20 × 3 runs), the page renderer stayed between
62,996,480 B and 73,211,904 B on desktop (median 65,896,448 B) and between 58,712,064 B and
66,945,024 B on mobile (median 61,194,240 B). It rises while the gallery and video images are
decoded, then plateaus — cycle 20 is lower than cycle 6 in both viewports, so the series does not
trend upwards.

## 6. Selected moments (median of 3 runs)

| Moment | Desktop renderer private | Mobile renderer private |
| --- | ---: | ---: |
| home idle 10 s | 33,955,840 B (34.0 MB) | 33,894,400 B (33.9 MB) |
| scrolled to bottom | 36,012,032 B (36.0 MB) | 35,934,208 B (35.9 MB) |
| six gallery slides | 37,916,672 B (37.9 MB) | 37,306,368 B (37.3 MB) |
| video opened, played, closed | 42,557,440 B (42.6 MB) | 41,144,320 B (41.1 MB) |
| search dialog | 43,270,144 B (43.3 MB) | 42,266,624 B (42.3 MB) |
| event page, 3 tabs | 56,840,192 B (56.8 MB) | 55,169,024 B (55.2 MB) |
| language fr→en→ar + theme | 63,307,776 B (63.3 MB) | 56,713,216 B (56.7 MB) |
| cycle 1 | 65,888,256 B (65.9 MB) | 61,698,048 B (61.7 MB) |
| cycle 6 (where the overall desktop peak occurred) | 72,433,664 B (72.4 MB) | 66,678,784 B (66.7 MB) |
| cycle 20 | 66,220,032 B (66.2 MB) | 60,567,552 B (60.6 MB) |

The full 87 samples per viewport (29 moments × 3 runs), with heap, renderer and all-Chrome
totals for each, are in `proof/memory-results.json`.

## 7. The all-Chrome number is a different measurement

The figure above — **page renderer private** — is the memory of the one renderer process that
holds the tab. It is the number Chrome's Task Manager shows per tab, and it is the number the
300 MB budget is about.

**Summing every Chrome process** (browser, GPU, network, storage, utility and renderers) is a
**different measurement of a different thing**, and it is reported here separately so nobody
confuses the two:

| All Chrome processes, private | Peak | Under 300 MB? |
| --- | ---: | --- |
| Desktop 1366×768 | 572,383,232 B (572.4 MB) | **no** |
| Mobile 390×844 | 494,342,144 B (494.3 MB) | **no** |

That total **exceeds 300 MB**, and it does so by a wide margin — even its minimum (348.6 MB
desktop, 327.1 MB mobile) is above the limit. The claim proved in this folder is therefore
narrow and exact: *the page's renderer stays far under 300 MB under this workload*. It is **not**
a claim that the whole browser stays under 300 MB, which is false on this machine.

## 8. How to reproduce

### The measurement (what produced these files)

```bash
cd frontend
npm run build
npm run preview -- --host 127.0.0.1 --port 4173      # leave running
```

In a second terminal, with the harness copied **outside** the repository:

```bash
cp frontend/scripts/measure-memory.mjs "$TEMP/proof-harness/"
MM_VIEWPORT=desktop node "$TEMP/proof-harness/measure-memory.mjs" http://127.0.0.1:4173/fr/
MM_VIEWPORT=mobile  node "$TEMP/proof-harness/measure-memory.mjs" http://127.0.0.1:4173/fr/
```

Windows only (private memory is read with `Get-Process`). Each run prints every moment and a JSON
report; it exits 1 if the peak page-renderer figure is over 300,000,000 bytes. The six runs behind
this folder exited 0.

### By hand, with Chrome's Task Manager (Shift+Esc)

1. Open a clean profile: `chrome.exe --user-data-dir=%TEMP%\proof-clean` (a fresh directory, no
   extensions, not signed in).
2. Go to `http://127.0.0.1:4173/fr/` with the preview server running.
3. Press **Shift+Esc**. Right-click the Task Manager header and enable *Memory footprint*,
   *Private memory footprint*, *JavaScript memory* and *CPU*.
4. Read the row for the tab: its **private memory footprint** is the "page renderer, private" column
   above (tens of MB), and its JavaScript memory tracks the heap column. The *Memory footprint*
   column is the larger working-set figure and is not the one measured here.
5. Repeat the moments: idle 10 s, scroll to the bottom, click through the six gallery arrows, open and
   play a video, use the search dialog, open an event page and click Infos / Règles / FAQ, switch
   fr→en→ar and toggle the theme. Press the bin (🗑) before each reading.
6. For the 20-cycle check, repeat that sequence 20 times without closing the tab: JavaScript memory
   settles, and the tab footprint rises while images are decoded, then plateaus.
7. Summing every row that belongs to Chrome is the "all Chrome processes" figure — that one is over
   300 MB even on a blank tab area on this machine.

## 9. Limits of this proof

- **It is a local build.** No deployed site was reachable or measured, so nothing here says anything
  about production hosting, CDN behaviour, HTTP headers or compression on a real host.
- One machine (Windows, i5-11300H, 8 GB RAM, Chrome 158). Different hardware, a different Chrome
  version, or a browser other than Chrome will give different numbers.
- "Private" means committed private bytes (`PrivateMemorySize64`), **not** working set. Chrome's
  Task Manager *Memory footprint* is a working-set figure and reads higher.
- Each run uses a fresh profile, so cache warm-up and signed-in state are excluded; a second visit
  with a warm cache may differ.
- Mobile was emulated with `Emulation.setDeviceMetricsOverride` at 390×844, DPR 1 — the same Chrome
  desktop process tree, not a real phone. Real mobile memory can differ substantially.
- Browsing was done on French pages (`/fr/`), with a language switch fr→en→ar inside the run.
- The 20-cycle check repeats an automated sequence; it is not a substitute for hours of real use.
- The renderer is identified by an allocation probe; if several renderers exist (a closed dialog can
  leave one briefly), the probe picks the one that grows. PIDs per run are in the JSON.
- Sampling happens between actions; a short-lived spike between two samples would not be captured.

## 10. Screenshots

Real captures: Chrome 158 with a fresh throw-away profile and no extensions, driven over the
DevTools protocol (`Page.captureScreenshot`) against the running local build at
`http://127.0.0.1:4173/`. Saved as PNG, then compressed to JPEG (quality 80) with the `sharp`
already present in `frontend/node_modules` — **no pixels were edited, cropped, retyped or mocked**;
the page content is whatever Chrome rendered at that moment. **LOCAL BUILD, not the live site.**

### Home, 1366 px
![Home page in French at 1366x900](screenshots/01-home-1366.jpg)

### Gallery
![Gallery section of the French home page](screenshots/02-gallery-1366.jpg)

### An open video (playing, with captions)
![Video dialog open, playing, with an English caption track](screenshots/03-video-open-1366.jpg)

### Search
![Search dialog open with the query "aer"](screenshots/04-search-1366.jpg)

### Event rules tab (French) — `/fr/events/desert-gate-sprint`, Règles selected
![Event page with the Règles tab selected and the rules list visible](screenshots/05-event-rules-fr-1366.jpg)

### The same page and tab in Arabic — `/ar/events/desert-gate-sprint`, `lang="ar"` `dir="rtl"`
![The same event rules tab in Arabic, right to left](screenshots/06-event-rules-ar-1366.jpg)

### Home, 390 px
![Home page in French at 390x844](screenshots/07-home-390.jpg)

## 11. Files

| File | What it is |
| --- | --- |
| `proof/README.md` | this document |
| `proof/memory-results.json` | raw results: every moment of all six runs in bytes, plus summary statistics, per-run peaks, environment and screenshot metadata |
| `proof/screenshots/01-home-1366.jpg` | home, French, 1366×900 |
| `proof/screenshots/02-gallery-1366.jpg` | gallery, 1366×900 |
| `proof/screenshots/03-video-open-1366.jpg` | video dialog playing with captions, 1366×900 |
| `proof/screenshots/04-search-1366.jpg` | search dialog with a query, 1366×900 |
| `proof/screenshots/05-event-rules-fr-1366.jpg` | event rules tab, French, 1366×900 |
| `proof/screenshots/06-event-rules-ar-1366.jpg` | the same page and tab, Arabic RTL, 1366×900 |
| `proof/screenshots/07-home-390.jpg` | home, French, 390×844 |
