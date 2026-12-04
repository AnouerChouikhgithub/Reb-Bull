# Image and media credits

All images and video in this project are original to it: they were generated
for this entry with an AI image model (Codebuff image generation), then
resized and compressed locally. They carry no third-party photographs, logos or copied text. No asset is loaded from a third-party host at runtime.

Each scene is exported to WebP at the widths the layout actually needs. Full
resolution originals are not kept in the repository or the build.

## Home sprint (`frontend/src/sprints/E/images/`)

| File | Scene | Widths | Source |
| --- | --- | --- | --- |
| `dawn-hero-*.webp` | Paraglider wing over misted pine ridges at dawn | 320, 640, 1280 | Generated for this project, 3 Dec 2026 |
| `thermals-*.webp` | Paraglider over coastal dunes at golden hour | 320, 640 | Derived from the shared scene library (generated 3 Dec 2026) |
| `delta-*.webp` | River delta from above at dusk | 320, 640 | Derived from the shared scene library |
| `murmuration-*.webp` | Starling murmuration over wetlands | 320, 640 | Derived from the shared scene library |
| `ridge-*.webp` | Sailplane above forested ridges | 320, 640 | Derived from the shared scene library |
| `summit-*.webp` | Hang glider under a starry sky | 320, 640 | Derived from the shared scene library |
| `cliffs-*.webp` | Sea cliffs from a light aircraft | 320, 640 | Derived from the shared scene library |

Derivation: `node src/sprints/E/prepare-images.mjs <hero-source.jpg>` from
`frontend/` (sharp, already a devDependency). It writes every file above and
prints the byte size of each.

## Video (`frontend/src/sprints/E/media/`)

| File | Content | Source |
| --- | --- | --- |
| `dawn-line.webm` | Five-second pan of the generated dawn frame with a title card, 640 × 360, VP9 | Recorded in Chromium from the project's own hero image, 3 Dec 2026 |

The clip is a project asset, not stock footage. It is fetched only when a
visitor opens a film and presses play; nothing autoplays.

## Gallery sprint (`frontend/src/sprints/C/images/`)

The six 320/1280 scenes listed in the gallery sprint are the shared originals
from which the home card widths are derived.

No image is loaded from a third-party host at runtime; all files above are
served from this repository.

## Fonts (`frontend/public/fonts/`)

| Family | Files | Licence |
| --- | --- | --- |
| Archivo Black | `archivo-black-latin.woff2` | SIL Open Font License 1.1 |
| Cairo | `cairo-arabic-400.woff2`, `cairo-arabic-700.woff2` | SIL Open Font License 1.1 |

Both families are self-hosted and subset for the glyphs the site needs, so no
font is requested from a third-party host. The full licence text and both
copyright notices are in `frontend/public/fonts/OFL.txt`.
