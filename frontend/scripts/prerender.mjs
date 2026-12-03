// Prerender every route to static HTML after the client and SSR builds.
//
// Each page ships its real markup and its own <head> (title, description,
// canonical, Open Graph, Twitter, hreflang, JSON-LD). Crawlers and link
// previews therefore see the page without running JavaScript. The browser
// still boots the SPA, so navigation stays instant.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

// ── Minimal DOM stubs: the shell reads document/window on mount only. ──────
const noop = () => {};
const store = new Map();
const element = {
  dataset: {},
  lang: 'en',
  dir: 'ltr',
  style: { setProperty: noop, removeProperty: noop },
  setAttribute: noop,
  getAttribute: () => null,
  appendChild: noop,
  remove: noop,
};
globalThis.window = {
  location: { pathname: '/', search: '', hash: '', origin: 'https://prends-tes-ailes.example' },
  history: { pushState: noop, replaceState: noop },
  addEventListener: noop,
  removeEventListener: noop,
  dispatchEvent: noop,
  scrollTo: noop,
  matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }),
  requestAnimationFrame: (callback) => setTimeout(callback, 0),
  cancelAnimationFrame: noop,
  localStorage: {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  },
  Event: class Event {},
};
globalThis.document = {
  documentElement: element,
  head: {
    querySelector: () => null,
    querySelectorAll: () => [],
    appendChild: noop,
  },
  body: { appendChild: noop },
  title: '',
  querySelector: () => null,
  querySelectorAll: () => [],
  getElementById: () => null,
  createElement: () => ({ setAttribute: noop, appendChild: noop }),
  addEventListener: noop,
};
Object.defineProperty(globalThis, 'navigator', {
  value: { language: 'en', languages: ['en'] },
  configurable: true,
});
globalThis.localStorage = globalThis.window.localStorage;

// ── Translations: core dictionaries plus the sprint parts. ────────────────
const i18nDir = path.join(root, 'src/i18n');
const languages = ['en', 'fr', 'ar'];
const dictionaries = {};

function mergeTranslations(language) {
  const core = JSON.parse(fs.readFileSync(path.join(i18nDir, `${language}.json`), 'utf8'));
  const merged = { ...core };
  const partsDir = path.join(i18nDir, 'parts');
  for (const file of fs.readdirSync(partsDir)) {
    const match = /^([^.]+)\.([a-z]{2})\.json$/.exec(file);
    if (!match || match[2] !== language) continue;
    Object.assign(merged, JSON.parse(fs.readFileSync(path.join(partsDir, file), 'utf8')));
  }
  return merged;
}

for (const language of languages) dictionaries[language] = mergeTranslations(language);

function translator(language) {
  const read = (dictionary, key) =>
    key.split('.').reduce((value, part) => value?.[part], dictionary);
  return (key, fallback = key) =>
    read(dictionaries[language] ?? {}, key) ?? read(dictionaries.en, key) ?? fallback;
}

// ── Render each route. ───────────────────────────────────────────────────
const server = await import(pathToFileURL(path.join(root, 'dist-ssr/entry-server.js')).href);
const { renderRoute, routeData, prerenderRoutes, routeMeta, metaHtml, routePath } = server;

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

const DYNAMIC_HEAD = [
  /<title>[\s\S]*?<\/title>/gi,
  /<meta (?:name|property)="(?:description|og:[a-z:_]+|twitter:[a-z:_]+)"[^>]*>/gi,
  /<link rel="(?:canonical|alternate)"[^>]*>/gi,
  /<script id="route-jsonld"[^>]*>[\s\S]*?<\/script>/gi,
  /<script type="application\/ld\+json">[\s\S]*?<\/script>/gi,
];

for (const route of prerenderRoutes()) {
  const pathname = routePath(route);
  const html = template.replace('<div id="root"></div>', `<div id="root">${renderRoute(route)}</div>`);

  let head = html;
  for (const pattern of DYNAMIC_HEAD) head = head.replace(pattern, '');

  const meta = routeMeta(route, translator(route.language), routeData(route));
  const dir = route.language === 'ar' ? 'rtl' : 'ltr';
  const withMeta = head
    .replace(/<html[^>]*>/, `<html lang="${route.language}" dir="${dir}">`)
    .replace('</head>', `    ${metaHtml(meta)}\n  </head>`);

  const file = path.join(dist, pathname.replace(/^\//, ''), 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, withMeta);
}

// ── Sitemap for every prerendered page. ──────────────────────────────────
const entries = prerenderRoutes()
  .map((route) => {
    const loc = routePath(route);
    return `  <url><loc>${loc}</loc></url>`;
  })
  .join('\n');
fs.writeFileSync(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`,
);

// Also expose /404.html so the host can serve a static-looking 404.
fs.copyFileSync(path.join(dist, 'index.html'), path.join(dist, '404.html'));

console.log(`[prerender] ${prerenderRoutes().length} pages and sitemap written`);
