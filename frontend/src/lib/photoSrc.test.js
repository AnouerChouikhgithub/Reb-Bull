import { describe, expect, it } from 'vitest';
import { photoSrc } from './photoSrc';
import { webpSrc } from './webp';

describe('image path variants', () => {
  it('derives main, thumbnail and poster variants without changing the stem', () => {
    expect(photoSrc('/Events/ROBOKIDS2026/IMG.1.JPG', 'main')).toBe('/Events/ROBOKIDS2026/IMG.1-main.webp');
    expect(photoSrc('/Events/ROBOKIDS2026/IMG.1.JPG', 'thumb')).toBe('/Events/ROBOKIDS2026/IMG.1-thumb.webp');
    expect(photoSrc('/Events/x/VID-a.mp4', 'poster')).toBe('/Events/x/VID-a-poster.webp');
  });

  it('leaves SVG, WebP and external URLs untouched', () => {
    for (const source of ['/logo.svg', '/photo.webp', 'https://example.com/a.jpg']) {
      expect(photoSrc(source)).toBe(source);
    }
    expect(photoSrc('/photo.png')).toBe('/photo-main.webp');
  });

  it('derives only the single WebP sibling for non-variant usage', () => {
    expect(webpSrc('/a/b.JFIF')).toBe('/a/b.webp');
    expect(webpSrc('/logo.svg')).toBeNull();
  });
});
