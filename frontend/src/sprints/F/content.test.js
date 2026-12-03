import { describe, expect, it } from 'vitest';
import coreAr from '../../i18n/ar.json';
import coreEn from '../../i18n/en.json';
import coreFr from '../../i18n/fr.json';
import {
  ATHLETES,
  STORIES,
  athleteIntroKey,
  athleteNameKey,
  buildSearchIndex,
  getStoryAthlete,
  relatedStories,
  storiesForAthlete,
  storiesForDiscipline,
} from '../../data/editorial';
import { filterEntries, normalizeSearch } from './searchUtils';
import { parsePath, routePath } from '../../lib/router';

const partModules = import.meta.glob('../../i18n/parts/*.json', { eager: true });
const CORE = { en: coreEn, fr: coreFr, ar: coreAr };
const LANGUAGES = ['en', 'fr', 'ar'];

// Values that are intentionally identical in every language.
const UNTRANSLATED_ALLOWED = new Set([
  'contact.email',
  'languages.en',
  'languages.fr',
  'languages.ar',
]);

function merge(language) {
  const merged = { ...CORE[language] };
  for (const [modulePath, module] of Object.entries(partModules)) {
    const match = /parts\/([^.]+)\.([a-z]{2})\.json$/.exec(modulePath);
    if (match?.[2] !== language) continue;
    Object.assign(merged, module.default ?? module);
  }
  return merged;
}

function flatten(value, prefix = '') {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return child && typeof child === 'object' ? flatten(child, path) : [[path, child]];
  });
}

const dictionaries = Object.fromEntries(LANGUAGES.map((language) => [language, merge(language)]));

const read = (dictionary, key) =>
  key.split('.').reduce((value, part) => value?.[part], dictionary);

const t = (language, key) => read(dictionaries[language], key) ?? read(dictionaries.en, key) ?? '';

describe('translations across every sprint', () => {
  it('have identical key sets and no empty strings', () => {
    const english = flatten(dictionaries.en).map(([key]) => key).sort();
    expect(flatten(dictionaries.fr).map(([key]) => key).sort()).toEqual(english);
    expect(flatten(dictionaries.ar).map(([key]) => key).sort()).toEqual(english);

    for (const language of LANGUAGES) {
      for (const [key, value] of flatten(dictionaries[language])) {
        expect(typeof value, key).toBe('string');
        expect(value.trim(), key).not.toBe('');
      }
    }
  });

  it('has no untranslated Latin copy in Arabic', () => {
    for (const [key, value] of flatten(dictionaries.ar)) {
      if (UNTRANSLATED_ALLOWED.has(key)) continue;
      if (!/[A-Za-z]/.test(value)) continue; // numbers and times are language-neutral
      expect(/[\u0600-\u06FF]/.test(value), `${key} is not translated to Arabic`).toBe(true);
    }
  });
});

describe('one editorial content model', () => {
  it('ships every story and athlete in every language', () => {
    for (const language of LANGUAGES) {
      for (const story of STORIES) {
        expect(t(language, `${story.copy}.title`), `${language}/${story.slug}`).toBeTruthy();
        expect(t(language, `${story.copy}.standfirst`), `${language}/${story.slug}`).toBeTruthy();
        for (const paragraph of ['p1', 'p2', 'p3', 'p4', 'p5']) {
          expect(
            t(language, `${story.copy}.body.${paragraph}`),
            `${language}/${story.slug}/${paragraph}`,
          ).toBeTruthy();
        }
        expect(t(language, story.coverAlt), `${language}/${story.slug}/alt`).toBeTruthy();
      }

      for (const athlete of ATHLETES) {
        expect(t(language, athleteNameKey(athlete)), `${language}/${athlete.slug}`).toBeTruthy();
        expect(t(language, athleteIntroKey(athlete)), `${language}/${athlete.slug}`).toBeTruthy();
      }
    }
  });

  it('has unique slugs and only real athlete references', () => {
    const storySlugs = STORIES.map((story) => story.slug);
    const athleteSlugs = ATHLETES.map((athlete) => athlete.slug);
    expect(new Set(storySlugs).size).toBe(storySlugs.length);
    expect(new Set(athleteSlugs).size).toBe(athleteSlugs.length);

    for (const story of STORIES) {
      if (story.athlete) {
        expect(athleteSlugs).toContain(story.athlete);
        expect(getStoryAthlete(story)?.slug).toBe(story.athlete);
      }
    }
  });

  it('builds related lists from the same records', () => {
    expect(relatedStories(STORIES[0].slug)).toHaveLength(3);
    expect(storiesForAthlete(ATHLETES[0].slug)).toHaveLength(3);
    expect(storiesForDiscipline('gliding')).toHaveLength(3);
    expect(storiesForDiscipline('gliding')[0].category).toBe('gliding');
  });

  it('builds the search index from the content, not a fetched file', () => {
    for (const language of LANGUAGES) {
      const entries = buildSearchIndex((key, fallback = key) => t(language, key) || fallback);
      expect(entries).toHaveLength(STORIES.length + ATHLETES.length);
      expect(entries.map((entry) => entry.type)).toContain('story');
      expect(entries.map((entry) => entry.type)).toContain('athlete');
      for (const entry of entries) {
        expect(entry.title, `${language}/${entry.slug}`).toBeTruthy();
        expect(entry.summary, `${language}/${entry.slug}`).toBeTruthy();
      }
    }
  });
});

describe('search and routes', () => {
  const entries = [
    {
      type: 'story',
      slug: 'the-quiet-line',
      title: 'The quiet line',
      summary: 'Vol plané au-dessus des crêtes.',
      meta: 'Gliding · 5 min read',
    },
  ];

  it('matches accents and case', () => {
    expect(normalizeSearch('Vol plané')).toBe('vol plane');
    expect(filterEntries(entries, 'PLANE')).toHaveLength(1);
    expect(filterEntries(entries, '   ')).toEqual([]);
    expect(filterEntries(entries, 'dunes')).toEqual([]);
  });

  it('parses locale-prefixed page URLs', () => {
    expect(parsePath('/en/')).toEqual({ name: 'home', language: 'en', slug: null, eventId: null, tab: null });
    expect(parsePath('/fr/story/first-light-over-the-dunes')).toMatchObject({
      name: 'story',
      language: 'fr',
      slug: 'first-light-over-the-dunes',
    });
    expect(parsePath('/ar/athlete/lina-sarraf')).toMatchObject({
      name: 'athlete',
      language: 'ar',
      slug: 'lina-sarraf',
    });
    expect(parsePath('/en/events/night-flight-challenge/rules')).toMatchObject({
      name: 'event',
      eventId: 'night-flight-challenge',
      tab: 'rules',
    });
    expect(parsePath('/en/search')).toMatchObject({ name: 'search' });
    expect(parsePath('/en/privacy')).toMatchObject({ name: 'privacy' });
    // An unknown section is a 404, not the home page.
    expect(parsePath('/en/nowhere')).toMatchObject({ name: 'notFound' });
  });

  it('builds canonical paths for every route', () => {
    expect(routePath({ name: 'home', language: 'en' })).toBe('/en/');
    expect(routePath({ name: 'events', language: 'fr' })).toBe('/fr/events');
    expect(
      routePath({ name: 'event', language: 'ar', eventId: 'thermal-cup', tab: 'faq' }),
    ).toBe('/ar/events/thermal-cup/faq');
    expect(routePath({ name: 'story', language: 'en', slug: 'the-quiet-line' })).toBe(
      '/en/story/the-quiet-line',
    );
  });
});
