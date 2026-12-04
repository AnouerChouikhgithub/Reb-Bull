// Guards H2 from AUDIT.md: index.html writes several meta tags across lines,
// so the old one-line regexes did not strip them and every prerendered page
// ended up with two descriptions. The stripper must ignore attribute spacing
// and line breaks, and must keep the tags that are not per-route.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { stripDynamicHead } from './head';
import { metaHtml, routeMeta } from './meta';
import { routePath } from './router';

const template = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');

const count = (html, pattern) => (html.match(pattern) ?? []).length;
const TITLE = /<title\b[^>]*>[\s\S]*?<\/title>/gi;
const DESCRIPTION = /<meta\b[^>]*\bname\s*=\s*["']description["'][^>]*>/gi;
const CANONICAL = /<link\b[^>]*\brel\s*=\s*["']canonical["'][^>]*>/gi;
const OG = (property) =>
  new RegExp(`<meta\\b[^>]*\\bproperty\\s*=\\s*["']${property}["'][^>]*>`, 'gi');

describe('prerender head stripping', () => {
  it('removes the template title and every per-route meta tag, however it is wrapped', () => {
    const stripped = stripDynamicHead(template);

    expect(count(stripped, TITLE)).toBe(0);
    expect(count(stripped, DESCRIPTION)).toBe(0);
    expect(count(stripped, CANONICAL)).toBe(0);
    expect(count(stripped, OG('og:title'))).toBe(0);
    expect(count(stripped, OG('og:url'))).toBe(0);
    expect(count(stripped, OG('og:image'))).toBe(0);
    expect(count(stripped, /<link\b[^>]*\brel\s*=\s*["']alternate["'][^>]*>/gi)).toBe(0);
  });

  it('keeps the tags a page still needs', () => {
    const stripped = stripDynamicHead(template);

    expect(stripped).toContain('name="viewport"');
    expect(stripped).toContain('name="theme-color"');
    expect(stripped).toContain('rel="preload"');
    expect(stripped).toContain('rel="sitemap"');
    expect(stripped).toContain('id="root"');
  });

  it('handles any attribute spacing, order, quoting and line breaks', () => {
    const markup = [
      '<meta\r\n      name = "description"\r\n      content="one"\r\n    />',
      "<meta content='two' property='og:title'>",
      '<meta\n  content="three"\n  name="twitter:description"\n>',
      '<link\n  href="/x"\n  rel = "canonical"\n>',
      '<link rel="stylesheet" href="/app.css">',
      '<meta charset="UTF-8">',
    ].join('\n');

    const stripped = stripDynamicHead(markup);

    expect(stripped).not.toContain('one');
    expect(stripped).not.toContain('two');
    expect(stripped).not.toContain('three');
    expect(stripped).not.toContain('canonical');
    expect(stripped).toContain('rel="stylesheet"');
    expect(stripped).toContain('charset="UTF-8"');
  });

  it('leaves exactly one title and each social tag on a prerendered page', () => {
    const route = { name: 'event', language: 'fr', eventId: 'thermal-cup', tab: 'rules' };
    const meta = routeMeta(route, (key) => key, {
      event: { id: 'thermal-cup', start: '2026-07-19T07:00:00Z', city: 'saint-auban' },
    });
    const html = stripDynamicHead(template).replace('</head>', `${metaHtml(meta)}\n  </head>`);

    expect(routePath(route)).toBe('/fr/events/thermal-cup/rules');
    expect(count(html, TITLE)).toBe(1);
    expect(count(html, DESCRIPTION)).toBe(1);
    expect(count(html, CANONICAL)).toBe(1);
    expect(count(html, OG('og:title'))).toBe(1);
    expect(count(html, OG('og:url'))).toBe(1);
    expect(count(html, OG('og:image'))).toBe(1);
  });
});
