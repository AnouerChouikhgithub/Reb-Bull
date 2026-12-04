// Per-route document metadata: title, description, canonical, Open Graph,
// Twitter card, hreflang alternates and one JSON-LD block per page type.
//
// The same objects drive the browser (applyMeta) and the static prerender
// (metaHtml), so a shared link and a crawled page can never disagree.

import {
  SUPPORTED_LANGUAGES,
  LANGUAGE_PATHS,
  OPEN_GRAPH_LOCALES,
  PAGE_META,
  SITE_ORIGIN,
} from '../i18n/languageRoutes.js';
import { routePath } from './router.js';
import { athleteIntroKey, athleteNameKey } from '../data/editorial.js';

const SITE_NAME = 'Prends tes ailes';
const OG_IMAGE = '/og-cover.jpg';
const OG_IMAGE_ALT = 'An origami wing beside a dawn ridge — the Prends tes ailes cover.';

const LANGUAGE_NAMES = { en: 'English', fr: 'Français', ar: 'العربية' };

function clip(value, max = 155) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).replace(/[\s,.;:—-]\S*$/, '')}…`;
}

function pageName(route, t) {
  switch (route.name) {
    case 'story':
      return t('sprintF.story.eyebrow');
    case 'athlete':
      return t('sprintF.athlete.eyebrow');
    case 'events':
      return t('sprintD.eyebrow');
    case 'event':
      return t('sprintD.eyebrow');
    case 'search':
      return t('sprintF.search.eyebrow');
    case 'contact':
      return t('sprintF.contact.eyebrow');
    case 'privacy':
      return t('sprintG.privacy.eyebrow');
    case 'notFound':
      return t('sprintF.common.notFoundTitle');
    default:
      return null;
  }
}

/**
 * Metadata for a route.
 * `t` is the active translator; `data` carries the resolved story / athlete /
 * event so the title uses the same copy as the page itself.
 */
export function routeMeta(route, t, data = {}) {
  const path = routePath(route);
  const locale = OPEN_GRAPH_LOCALES[route.language] ?? 'en_US';
  const homeMeta = PAGE_META[route.language] ?? PAGE_META.en;
  const site = SITE_ORIGIN ? SITE_ORIGIN : '';

  let title = homeMeta.title;
  let description = homeMeta.description;
  let type = 'website';
  let jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: site ? `${site}${path}` : path,
    inLanguage: route.language,
    description,
  };

  if (route.name === 'story' && data.story) {
    // `copy` is the story's own i18n prefix: the four F stories and the two G
    // stories live in different dictionaries, so never assume one of them.
    const copy = data.story.copy;
    title = `${t(`${copy}.title`)} — ${SITE_NAME}`;
    description = clip(t(`${copy}.standfirst`));
    type = 'article';
    jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: t(`${data.story.copy}.title`),
      description,
      datePublished: data.story.date,
      inLanguage: route.language,
      image: OG_IMAGE,
      author: data.athlete
        ? {
            '@type': 'Person',
            name: t(athleteNameKey(data.athlete)),
          }
        : { '@type': 'Organization', name: SITE_NAME },
      isPartOf: { '@type': 'WebSite', name: SITE_NAME },
    };
  } else if (route.name === 'athlete' && data.athlete) {
    title = `${t(athleteNameKey(data.athlete))} — ${SITE_NAME}`;
    description = clip(t(athleteIntroKey(data.athlete)));
    type = 'profile';
    jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: t(athleteNameKey(data.athlete)),
      description,
      jobTitle: t('sprintF.athlete.eyebrow'),
      knowsLanguage: [LANGUAGE_NAMES[route.language] ?? 'English'],
      url: site ? `${site}${path}` : path,
    };
  } else if (route.name === 'event' && data.event) {
    const eventTitle = t(`sprintD.events.${data.event.id}.title`);
    // The Rules and FAQ pages are prerendered too, so each tab names itself
    // instead of repeating the Info page title.
    title = route.tab && route.tab !== 'info'
      ? `${t(`sprintD.eventPage.${route.tab}`)} — ${eventTitle} — ${SITE_NAME}`
      : `${eventTitle} — ${SITE_NAME}`;
    description = clip(t(`sprintD.events.${data.event.id}.description`));
    type = 'article';
    jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: t(`sprintD.events.${data.event.id}.title`),
      description,
      startDate: data.event.start,
      eventStatus: 'https://schema.org/EventScheduled',
      location: {
        '@type': 'Place',
        name: t(`sprintD.cities.${data.event.city}`),
        address: t(`sprintD.cities.${data.event.city}`),
      },
      inLanguage: route.language,
      url: site ? `${site}${path}` : path,
    };
  } else if (route.name === 'events') {
    title = `${t('sprintD.title')} — ${SITE_NAME}`;
    description = clip(t('sprintD.intro'));
  } else if (route.name === 'search') {
    title = `${t('sprintF.search.title')} — ${SITE_NAME}`;
    description = clip(t('sprintF.search.intro'));
  } else if (route.name === 'contact') {
    title = `${t('sprintF.contact.title')} — ${SITE_NAME}`;
    description = clip(t('sprintF.contact.intro'));
  } else if (route.name === 'privacy') {
    title = `${t('sprintG.privacy.title')} — ${SITE_NAME}`;
    description = clip(t('sprintG.privacy.intro'));
  } else if (route.name === 'notFound') {
    title = `${t('sprintF.common.notFoundTitle')} — ${SITE_NAME}`;
    description = clip(t('sprintF.common.notFoundBody'));
  }

  const canonical = `${site}${path}`;
  const alternates = SUPPORTED_LANGUAGES.map((language) => ({
    language,
    href: `${site}/${language}/`,
  }));
  const page = pageName(route, t);

  return {
    title,
    description,
    canonical,
    locale,
    type,
    image: `${site}${OG_IMAGE}`,
    imageAlt: OG_IMAGE_ALT,
    page,
    language: route.language,
    jsonLd,
    alternates,
    siteName: SITE_NAME,
  };
}

function upsertMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function upsertLink(rel, href, extra = {}) {
  const hreflang = extra.hreflang ? `[hreflang="${extra.hreflang}"]` : '';
  let element = document.head.querySelector(`link[rel="${rel}"]${hreflang}`);
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', rel);
    if (extra.hreflang) element.setAttribute('hreflang', extra.hreflang);
    document.head.appendChild(element);
  }
  element.setAttribute('href', href);
}

/** Applies metadata to the live document. */
export function applyMeta(meta) {
  if (typeof document === 'undefined') return;
  document.title = meta.title;
  document.documentElement.lang = meta.language;
  upsertMeta('name', 'description', meta.description);

  upsertLink('canonical', meta.canonical);
  for (const alternate of meta.alternates) {
    upsertLink('alternate', alternate.href, { hreflang: alternate.language });
  }
  upsertLink('alternate', meta.canonical, { hreflang: 'x-default' });

  upsertMeta('property', 'og:type', meta.type);
  upsertMeta('property', 'og:site_name', meta.siteName);
  upsertMeta('property', 'og:locale', meta.locale);
  upsertMeta('property', 'og:url', meta.canonical);
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:image', meta.image);
  upsertMeta('property', 'og:image:alt', meta.imageAlt);
  upsertMeta('property', 'og:image:width', '1200');
  upsertMeta('property', 'og:image:height', '630');

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);
  upsertMeta('name', 'twitter:image', meta.image);
  upsertMeta('name', 'twitter:image:alt', meta.imageAlt);

  let json = document.getElementById('route-jsonld');
  if (!json) {
    json = document.createElement('script');
    json.id = 'route-jsonld';
    json.type = 'application/ld+json';
    document.head.appendChild(json);
  }
  json.textContent = JSON.stringify(meta.jsonLd);
}

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

/** The head tags for a prerendered page. */
export function metaHtml(meta) {
  const alternates = meta.alternates
    .map(
      (alternate) =>
        `<link rel="alternate" hreflang="${alternate.language}" href="${escapeHtml(alternate.href)}">`,
    )
    .join('\n    ');
  return [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}">`,
    `<link rel="canonical" href="${escapeHtml(meta.canonical)}">`,
    alternates,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(meta.canonical)}">`,
    `<meta property="og:type" content="${meta.type}">`,
    `<meta property="og:site_name" content="${escapeHtml(meta.siteName)}">`,
    `<meta property="og:locale" content="${meta.locale}">`,
    `<meta property="og:url" content="${escapeHtml(meta.canonical)}">`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}">`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}">`,
    `<meta property="og:image" content="${escapeHtml(meta.image)}">`,
    `<meta property="og:image:alt" content="${escapeHtml(meta.imageAlt)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}">`,
    `<meta name="twitter:image" content="${escapeHtml(meta.image)}">`,
    `<meta name="twitter:image:alt" content="${escapeHtml(meta.imageAlt)}">`,
    `<script id="route-jsonld" type="application/ld+json">${JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ');
}

export { LANGUAGE_PATHS };
