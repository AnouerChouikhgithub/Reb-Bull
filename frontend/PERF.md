# Performance and memory — Prends tes ailes

**Peak page renderer, private: 70 299 648 B (67.0 MiB), desktop 1366×768.**
Mobile 390×844: 60.9 MiB. Limit: 300 000 000 B. Both places are well under it;
the exit status of `npm run measure:memory` is the check (0 = under budget).

- Metric: **private bytes of the page's renderer process** (`Get-Process.PrivateMemorySize64`
  on the renderer that holds the tab), peak over one browsing session.
- Date: 2026-12-04.
- Machine: Windows 11 Pro 10.0.26300, Intel Core i5-11300H, 7.8 GB RAM,
  Chrome 158.0.8127.108. Commit `fc78039`.
- The other two figures this run reports are kept separate and never compared with
  the 300 MB budget: the page's **JS heap** peaked at 4.9 MiB (desktop) / 4.8 MiB
  (mobile), and **all Chrome processes** of the test instance summed to 526.2 MiB
  (desktop) / 411.5 MiB (mobile). The all-Chrome figure is a whole-browser total
  and does not meet 300 MB; a blank profile already uses a few hundred MiB.

## How to reproduce

```bash
cd frontend
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
# in a second terminal
npm run measure:memory -- http://127.0.0.1:4173/fr/
```

`scripts/measure-memory.mjs` starts its own Chrome against a throw-away profile
per viewport, so nothing is inherited from an open browser. It browses the home
page, scrolls it, clicks the six gallery slides, opens/plays/closes the video,
opens the search dialog, visits a story, an athlete and an event page (all three
tabs), switches language and toggles the theme twice, then repeats the same
browsing 20 times in the same tab. It prints each moment, then the three peaks,
the JSON with every sample, and fails (`exit 1`) when the peak renderer figure
exceeds 300 000 000 B. It needs Windows for the private-memory sampling, Chrome
on the machine (or `CHROME_PATH`), and Node 22.

Chrome's own view: close every Chrome window, open a clean profile
(`chrome.exe --user-data-dir=%TEMP%\pta-clean`), open one tab on
`http://127.0.0.1:4173/fr/`, press **Shift+Esc** and enable *Memory footprint*
(= private working set, larger than private bytes), *Private memory footprint*
and *JavaScript memory*. The tab's row is the renderer; the "Private memory
footprint" there is the same metric as the peak above, sampled by hand.

## Eight techniques, and where they stand

Measured numbers only; a blank cell means the technique has no measurement of its
own in this file. "Verified" means the state was checked against a running build,
not only intended.

| # | Technique | State | Measured |
| --- | --- | --- | --- |
| 1 | Route code is split into lazy chunks (`React.lazy` + `Suspense`) | applied, verified | 5 chunks, 24 453 B raw / 8 254 B gzip, absent from the first load of `/fr/` |
| 2 | Gallery 1280 px images load only when the gallery nears the viewport (`IntersectionObserver`) | applied, verified | first load of `/fr/`: 17 requests / 311 832 B, 0 × 1280 px gallery images (was 20 / 518 169 B and 3 images) |
| 3 | Stage photo and thumbnails ship 320 px with `loading="lazy"` and `decoding="async"` | applied, verified | gallery image set: 12 files / 665 885 B; widest slides 119 422 B and 118 506 B |
| 4 | The video dialog mounts only while open and drops its `<track>` on close | applied, verified | 20-cycle run: listeners 338 → 338, DOM nodes 669 → 850 (one-time lazy mount) |
| 5 | The search dialog / menu is split out of the first load | **not done** | — (no change was made, so there is nothing to measure) |
| 6 | Long-lived immutable cache headers for hashed `/assets/` files | **not done** | — (needs a deployment to measure the second visit) |
| 7 | Locale dictionaries are split per route | **not done** | — (excluded from this track; the eager glob still ships three locales) |
| 8 | No third-party script, font or image request | applied, verified | first load of `/fr/`: 17 requests, all same-origin |

Items 5–7 are the ones that would need a new measurement before they could be
called wins; none of them was attempted here, so none is claimed.

## Limits of these numbers

- One machine, one browser, one run per viewport. The peak is the maximum over
  every recorded moment of that run; earlier 5-run series on the same machine put
  the page renderer between 54.7 and 58.6 MiB (see `AUDIT.md` §9.2), so treat
  run-to-run spread as real.
- The renderer is identified once per run by allocating an 80 MiB `Uint8Array` in
  the page and taking the renderer whose private bytes grew most. If that probe
  fails to identify it, the script reports `n/a` rather than guessing.
- Chrome's image cache keeps decoded 1280 px photos; the 20-cycle series still
  raises renderer private memory because of it. That rise is not separated from
  any retained-node share, so it is not claimed as fixed and not claimed as a leak.
- Lighthouse was not installed, so LCP/INP/CLS are not measured here.
- The whole-browser total is noisy by nature: it includes browser, GPU, network
  and utility processes and does not trend.
- All 141 routes are prerendered to static HTML; the browser still renders the
  tree again with `createRoot` before it is interactive.

Earlier measurements (first-load bytes, per-moment tables, the leak investigation)
are in `AUDIT.md` §1–§3 and §9.
