// Derives the home sprint's responsive WebP set. Run from frontend/:
//   node src/sprints/E/prepare-images.mjs <path-to-hero-source-image>
//
// Story scenes are the shared image library in ../C/images (original to this
// project). The hero is the dawn frame generated for this sprint. Only the
// exported widths below are published; no full-resolution original is kept.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, 'images');
const storyDir = path.join(here, '..', 'C', 'images');
const heroSource = process.argv[2];
const scenes = ['thermals', 'delta', 'murmuration', 'ridge', 'summit', 'cliffs'];

await fs.mkdir(outDir, { recursive: true });

for (const id of scenes) {
  const input = path.join(storyDir, `${id}-1280.webp`);
  await sharp(input).resize({ width: 320 }).webp({ quality: 68 }).toFile(path.join(outDir, `${id}-320.webp`));
  await sharp(input).resize({ width: 640 }).webp({ quality: 62 }).toFile(path.join(outDir, `${id}-640.webp`));
}

if (heroSource) {
  for (const width of [320, 640, 1280]) {
    await sharp(heroSource)
      .resize({ width })
      .webp({ quality: width === 1280 ? 72 : 68 })
      .toFile(path.join(outDir, `dawn-hero-${width}.webp`));
  }
}

const files = await fs.readdir(outDir);
let total = 0;
for (const file of files.sort()) {
  const { size } = await fs.stat(path.join(outDir, file));
  total += size;
  process.stdout.write(`${file}\t${(size / 1024).toFixed(1)} kB\n`);
}
process.stdout.write(`total\t${(total / 1024).toFixed(1)} kB\n`);
