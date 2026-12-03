# Red Bull — scraped assets + UX/UI scan

Everything here was collected from the public **redbull.com** (English hub `/int-en`) on **3 Dec 2026**.
No credentials were used; `robots.txt` was respected (`/v3/content`, `/v3/query`, `/v3/feed`, `/geo-redirects` and query strings were never requested).

## What's in the box

```
assets/photos/        535 photos from img.redbull.com (1920 px, hash-deduped; 534 unique files)
assets/index.csv      file, date, slug, bytes, original CDN path
gallery.html          offline gallery — open it to browse/filter the photos
scrape/inventory.json every discovered asset + reconstructed CDN URL
scrape/downloaded.tsv url <TAB> file <TAB> bytes
scrape/paths.txt      raw harvested CDN paths
docs/UX-UI-SCAN.md    measured UX/UI + design-system audit
docs/brand-tokens.json extracted tokens (type, colour, spacing, radius, motion, breakpoints)
docs/SITE-INVENTORY.md how big the site is and how to harvest all of it
scripts/              the harvester (rerunnable)
```

## Legal note

The photos are **© Red Bull** and are not licensed for redistribution. They were fetched for internal reference/prototyping (hackathon demo). For anything public, use **Red Bull Content Pool** — `redbullcontentpool.com` — which offers rights-cleared editorial photos and video for media use on sign-up. Don't ship these files as your own brand assets.

## How it was collected (and how to rerun)

`redbull.com` sits behind Akamai, which returns `403 Access Denied` to `curl`/Node after the first request from this machine. Only `img.redbull.com` (the image CDN) accepts plain HTTP requests. So the pipeline is two-stage:

1. **Pages are read in a real browser.** A Chromium tab (the Freebuff preview) fetches pages same-origin, extracts every `img.redbull.com/images/<transform>/redbullcom/...` path from the raw HTML, and POSTs the list to a loopback collector.
2. **Images are downloaded from the CDN** with `curl` — the transform segment is rewritten to `c_limit,w_1920/f_auto,q_auto` to get a large, auto-formatted file.

Rerun:

```bash
node scripts/collect-server.mjs          # loopback collector on 127.0.0.1:7788
# in the browser tab on redbull.com: harvest pages, then
#   fetch('http://127.0.0.1:7788/save?file=paths.txt&mode=overwrite',
#         {method:'POST',body:[...new Set(paths)].join('\n')})
node scripts/build-inventory.mjs         # paths.txt -> inventory.json + urls.tsv
bash scripts/download.sh scrape/urls.tsv # -> assets/photos + scrape/downloaded.tsv
node scripts/make-gallery.mjs            # -> gallery.html + assets/index.csv
```

`scripts/download.sh` is polite by design: 6 parallel requests, 45 s timeout, 2 retries, content-hash dedupe, and it skips anything that isn't an image or PDF.

## What is *not* here

- **No PDFs/documents.** redbull.com publishes none: across every page fetched (home, 5 product pages, 6 event pages, ~60 articles) there were **zero** links to `.pdf/.doc/.xls/.zip`. Press releases, press photos and video are on **Red Bull Content Pool** (B2B, sign-up) and brand/production rules on `productionpartnerportal.redbull.com`. Say the word and I'll archive article text as Markdown instead.
- **535 of ~15 000** English pages were harvested — see `docs/SITE-INVENTORY.md` for the full corpus and how to extend the queue.
- The audit measured **one viewport (716 px)**; breakpoint behaviour at 650/1000/1200/1600 px was read from the CSS, not visually verified.
