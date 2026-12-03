// Path-based routing — canonical, locale-prefixed URLs.
//
//   /en/                        home
//   /en/story/<slug>            story page
//   /en/athlete/<slug>          athlete page
//   /en/events                  events hub
//   /en/events/<id>[/<tab>]      event page (info | rules | faq)
//   /en/search                  search
//   /en/contact                 contact
//   /en/privacy                 privacy, cookies & credits
//   anything else               404
//
// The hash is only used for in-page anchors (#hero, #disciplines, #gallery),
// which is what Red Bull does too. Legacy "#/story/<slug>" links are converted
// to path URLs on load so old shared links never break.
//
// Self-contained and dependency-free: it works during the prerender build
// wherever `window` exists, and the pure functions stay testable.

import { useEffect, useState } from 'react';
import { DEFAULT_LANGUAGE } from '../constants/i18nConfig.js';
import { SUPPORTED_LANGUAGES } from '../i18n/languageRoutes.js';

export const EVENT_TABS = ['info', 'rules', 'faq'];
const SUPPORTED = new Set(SUPPORTED_LANGUAGES);
const NAV_EVENT = 'sitenavigationchange';

/** Splits `/fr/story/x` into its language and the segments after it. */
export function splitPath(pathname) {
  const clean = String(pathname ?? '/').split(/[?#]/)[0];
  const segments = clean.split('/').filter(Boolean);
  const hasLocale = SUPPORTED.has(segments[0]);
  return {
    language: hasLocale ? segments[0] : DEFAULT_LANGUAGE,
    segments: hasLocale ? segments.slice(1) : segments,
  };
}

/** Where a path points. Unknown sections are a 404, not the home page. */
export function parsePath(pathname) {
  const { language, segments } = splitPath(pathname);
  const [section, id, tab] = segments;

  if (!segments.length) return { name: 'home', language, slug: null, eventId: null, tab: null };
  if (section === 'story' && id) {
    return { name: 'story', language, slug: id, eventId: null, tab: null };
  }
  if (section === 'athlete' && id) {
    return { name: 'athlete', language, slug: id, eventId: null, tab: null };
  }
  if (section === 'events' && !id) {
    return { name: 'events', language, slug: null, eventId: null, tab: null };
  }
  if (section === 'events' && id) {
    return {
      name: 'event',
      language,
      slug: null,
      eventId: id,
      tab: EVENT_TABS.includes(tab) ? tab : 'info',
    };
  }
  if (segments.length === 1 && ['search', 'contact', 'privacy'].includes(section)) {
    return { name: section, language, slug: null, eventId: null, tab: null };
  }
  return { name: 'notFound', language, slug: null, eventId: null, tab: null };
}

/** The canonical path for a route. */
export function routePath(route) {
  const base = `/${route.language}`;
  switch (route.name) {
    case 'story':
      return `${base}/story/${route.slug}`;
    case 'athlete':
      return `${base}/athlete/${route.slug}`;
    case 'events':
      return `${base}/events`;
    case 'event':
      return `${base}/events/${route.eventId}${
        route.tab && route.tab !== 'info' ? `/${route.tab}` : ''
      }`;
    case 'search':
    case 'contact':
    case 'privacy':
      return `${base}/${route.name}`;
    case 'home':
      return `${base}/`;
    default:
      return `${base}/`;
  }
}

/** Absolute URL for a path, used by metadata and the share row. */
export function absoluteUrl(path) {
  if (typeof window === 'undefined' || !window.location) return path;
  return `${window.location.origin}${path}`;
}

/** SPA navigation: push a real URL, then let the route hook re-render. */
export function navigate(path, { replace = false, hash = '' } = {}) {
  if (typeof window === 'undefined' || !window.history) return;
  const target = `${path}${hash ? `#${hash.replace(/^#/, '')}` : ''}`;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  // Same URL still needs an event so an anchor click scrolls again.
  if (target === current) {
    window.dispatchEvent(new Event(NAV_EVENT));
    return;
  }
  if (replace) window.history.replaceState(null, '', target);
  else window.history.pushState(null, '', target);
  window.dispatchEvent(new Event(NAV_EVENT));
}

/**
 * Turns a legacy "#/story/<slug>" URL into its path equivalent. Returns the
 * canonical path, or null when there is nothing to migrate.
 */
export function legacyHashPath(hash) {
  const path = String(hash ?? '').replace(/^#/, '');
  if (!path.startsWith('/')) return null;
  const [section, id] = path.split('/').filter(Boolean);
  if (!section) return null;
  if (section === 'story' && id) return `/story/${id}`;
  if (section === 'athlete' && id) return `/athlete/${id}`;
  if (section === 'search') return '/search';
  if (section === 'contact') return '/contact';
  if (section === 'events' && id) return `/events/${id}`;
  if (section === 'events') return '/events';
  return null;
}

export function useRoute() {
  const [route, setRoute] = useState(() => parsePath(window.location.pathname));

  useEffect(() => {
    const sync = () => setRoute(parsePath(window.location.pathname));
    window.addEventListener('popstate', sync);
    window.addEventListener(NAV_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(NAV_EVENT, sync);
    };
  }, []);

  return route;
}

/**
 * One global listener turns same-origin links into SPA navigations, so every
 * anchor keeps a real URL (crawlable, open-in-new-tab works) and still feels
 * instant in the app.
 */
export function initRouter() {
  if (typeof document === 'undefined') return;

  const legacy = legacyHashPath(window.location.hash);
  if (legacy) {
    const { language } = splitPath(window.location.pathname);
    window.history.replaceState(null, '', `/${language}${legacy}`);
  }

  if (window.__siteRouterReady) return;
  window.__siteRouterReady = true;

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest?.('a[href]');
    if (!anchor) return;
    if (anchor.target && anchor.target !== '_self') return;
    if (anchor.hasAttribute('download')) return;

    const url = new URL(anchor.href, window.location.href);
    if (url.origin !== window.location.origin) return;

    const next = parsePath(url.pathname);
    if (next.name === 'notFound') return;

    event.preventDefault();
    navigate(url.pathname, { hash: url.hash });
  });
}

/** Scrolls to the URL hash after a navigation, once layout has settled. */
export function scrollToHash(hash, { smooth = false } = {}) {
  const id = String(hash ?? '').replace(/^#/, '');
  if (!id) {
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previous;
    return;
  }

  const target = document.getElementById(id);
  if (!target) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ block: 'start', behavior: smooth && !reduced ? 'smooth' : 'auto' });
}
