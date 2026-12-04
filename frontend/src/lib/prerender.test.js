// Guards the prerendered pages: every route the build writes must exist and
// must carry real metadata, drawn from the shipped dictionaries.
import { describe, expect, it } from 'vitest';
import { prerenderRoutes, routeData } from '../entry-server';
import { routeMeta } from './meta';
import { routePath } from './router';
import { EVENT_TABS, EVENTS } from '../data/events';
import { SUPPORTED_LANGUAGES } from '../i18n/languageRoutes';
import en from '../i18n/en.json';
import fr from '../i18n/fr.json';
import ar from '../i18n/ar.json';

const partModules = import.meta.glob('../i18n/parts/*.json', { eager: true });
const CORE = { en, fr, ar };

function mergeParts(language) {
  const merged = {};
  for (const [path, module] of Object.entries(partModules)) {
    const match = path.match(/\/parts\/([^.]+)\.([a-z]{2})\.json$/);
    if (!match || match[2] !== language) continue;
    Object.assign(merged, module?.default ?? module ?? {});
  }
  return merged;
}

const DICTIONARIES = Object.fromEntries(
  SUPPORTED_LANGUAGES.map((language) => [language, { ...CORE[language], ...mergeParts(language) }]),
);

const read = (dictionary, key) =>
  key.split('.').reduce((value, part) => value?.[part], dictionary);

function translator(language) {
  return (key, fallback = key) =>
    read(DICTIONARIES[language], key) ?? read(DICTIONARIES.en, key) ?? fallback;
}

// A raw key is a dotted path such as sprintF.privacy.title or home.stories.x.y.
const RAW_KEY = /\b(?:sprint[A-G]|home|gallery|story|a11y)\.[A-Za-z0-9_.]+/;

describe('prerendered routes', () => {
  const routes = prerenderRoutes();

  it('covers the hub pages and every tab of every event', () => {
    const paths = routes.map(routePath);
    expect(new Set(paths).size).toBe(paths.length);
    expect(routes.filter((route) => route.name === 'event')).toHaveLength(
      SUPPORTED_LANGUAGES.length * EVENTS.length * EVENT_TABS.length,
    );

    for (const language of SUPPORTED_LANGUAGES) {
      for (const event of EVENTS) {
        for (const tab of EVENT_TABS) {
          const suffix = tab === 'info' ? '' : `/${tab}`;
          expect(paths).toContain(`/${language}/events/${event.id}${suffix}`);
        }
      }
    }
    expect(routes).toHaveLength(141);
  });

  it('gives every route a real title, description and page name', () => {
    for (const route of routes) {
      const meta = routeMeta(route, translator(route.language), routeData(route));
      const where = `${route.language} ${routePath(route)}`;

      expect(meta.title.trim(), where).not.toBe('');
      expect(meta.description.trim(), where).not.toBe('');
      expect(meta.title, where).not.toMatch(RAW_KEY);
      expect(meta.description, where).not.toMatch(RAW_KEY);
      if (route.name !== 'home') {
        expect(meta.page?.trim(), where).toBeTruthy();
        expect(meta.page, where).not.toMatch(RAW_KEY);
      }
    }
  });
});
