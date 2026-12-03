// One content model for the whole site.
//
// Before this module the home rails, the search index and the editorial pages
// each had their own story and athlete lists: six home stories that opened a
// modal, four "field notes" pages, five athletes without pages and three with.
// Now every surface reads these two arrays, so a card, a page, a search hit and
// a related list always point at the same record.

import { SCENES } from '../sprints/E/images.js';

/**
 * Stories: the home rail, the story pages, search, "more like this" and the
 * event pages all use these six.
 * `scene` picks the shared image set; `copy` is the i18n prefix.
 */
export const STORIES = [
  {
    slug: 'first-light-over-the-dunes',
    category: 'paragliding',
    minutes: 6,
    date: '2026-11-14',
    athlete: 'lina-sarraf',
    scene: 'ridge',
    copy: 'sprintF.stories.first-light-over-the-dunes',
    coverAlt: 'sprintG.storyAlt.first-light-over-the-dunes',
  },
  {
    slug: 'the-quiet-line',
    category: 'gliding',
    minutes: 5,
    date: '2026-10-02',
    athlete: 'milo-varenne',
    scene: 'thermals',
    copy: 'sprintF.stories.the-quiet-line',
    coverAlt: 'sprintG.storyAlt.the-quiet-line',
  },
  {
    slug: 'one-breath-before-release',
    category: 'skydiving',
    minutes: 7,
    date: '2026-09-19',
    athlete: null,
    scene: 'cliffs',
    copy: 'sprintF.stories.one-breath-before-release',
    coverAlt: 'sprintG.storyAlt.one-breath-before-release',
  },
  {
    slug: 'gates-at-blue-hour',
    category: 'drone-racing',
    minutes: 4,
    date: '2026-08-30',
    athlete: 'aya-okonkwo',
    scene: 'summit',
    copy: 'sprintF.stories.gates-at-blue-hour',
    coverAlt: 'sprintG.storyAlt.gates-at-blue-hour',
  },
  {
    slug: 'thermals-over-the-ridge',
    category: 'paragliding',
    minutes: 7,
    date: '2026-12-01',
    athlete: 'nour',
    scene: 'murmuration',
    copy: 'sprintG.stories.thermals-over-the-ridge',
    coverAlt: 'sprintG.stories.thermals-over-the-ridge.coverAlt',
  },
  {
    slug: 'cliffs-at-first-light',
    category: 'paramotor',
    minutes: 9,
    date: '2026-07-12',
    athlete: 'ilan',
    scene: 'delta',
    copy: 'sprintG.stories.cliffs-at-first-light',
    coverAlt: 'sprintG.stories.cliffs-at-first-light.coverAlt',
  },
].map((story) => ({
  ...story,
  image: SCENES[story.scene],
}));

/**
 * Athletes with a page each, a portrait and a career chart.
 * `copy` points at the existing display strings (F pages or home rail), so no
 * name is written twice.
 */
export const ATHLETES = [
  {
    slug: 'lina-sarraf',
    discipline: 'paragliding',
    country: 'tn',
    since: 2019,
    scene: 'ridge',
    copy: 'sprintF.athletes.lina-sarraf',
    results: [
      { season: 2021, podiums: 3 },
      { season: 2022, podiums: 5 },
      { season: 2023, podiums: 4 },
      { season: 2024, podiums: 7 },
      { season: 2025, podiums: 6 },
    ],
  },
  {
    slug: 'milo-varenne',
    discipline: 'gliding',
    country: 'fr',
    since: 2016,
    scene: 'thermals',
    copy: 'sprintF.athletes.milo-varenne',
    results: [
      { season: 2021, podiums: 2 },
      { season: 2022, podiums: 4 },
      { season: 2023, podiums: 6 },
      { season: 2024, podiums: 5 },
      { season: 2025, podiums: 8 },
    ],
  },
  {
    slug: 'aya-okonkwo',
    discipline: 'drone-racing',
    country: 'ng',
    since: 2021,
    scene: 'summit',
    copy: 'sprintF.athletes.aya-okonkwo',
    results: [
      { season: 2021, podiums: 1 },
      { season: 2022, podiums: 6 },
      { season: 2023, podiums: 9 },
      { season: 2024, podiums: 7 },
      { season: 2025, podiums: 11 },
    ],
  },
  {
    slug: 'nour',
    discipline: 'paragliding',
    country: 'tn',
    since: 2017,
    scene: 'murmuration',
    copy: 'home.athletes.nour',
    results: [
      { season: 2021, podiums: 2 },
      { season: 2022, podiums: 3 },
      { season: 2023, podiums: 3 },
      { season: 2024, podiums: 5 },
      { season: 2025, podiums: 4 },
    ],
  },
  {
    slug: 'ilan',
    discipline: 'gliding',
    country: 'fr',
    since: 2014,
    scene: 'cliffs',
    copy: 'home.athletes.ilan',
    results: [
      { season: 2021, podiums: 4 },
      { season: 2022, podiums: 3 },
      { season: 2023, podiums: 6 },
      { season: 2024, podiums: 8 },
      { season: 2025, podiums: 7 },
    ],
  },
  {
    slug: 'mira',
    discipline: 'aerobatics',
    country: 'ng',
    since: 2018,
    scene: 'delta',
    copy: 'home.athletes.mira',
    results: [
      { season: 2021, podiums: 1 },
      { season: 2022, podiums: 2 },
      { season: 2023, podiums: 4 },
      { season: 2024, podiums: 5 },
      { season: 2025, podiums: 9 },
    ],
  },
].map((athlete) => ({ ...athlete, image: SCENES[athlete.scene] }));

/**
 * Copy keys differ by source: the three editorial athletes have a base city,
 * the three home athletes only a country. One accessor keeps the page dumb.
 */
export function athleteNameKey(athlete) {
  return `${athlete.copy}.name`;
}

export function athleteIntroKey(athlete) {
  return athlete.copy.startsWith('home.athletes')
    ? `${athlete.copy}.note`
    : `${athlete.copy}.intro`;
}

export function athletePortraitAltKey() {
  return 'sprintG.athletePortraitAlt';
}

export function athleteBaseKey(athlete) {
  return athlete.copy.startsWith('home.athletes')
    ? `${athlete.copy}.country`
    : `${athlete.copy}.base`;
}

export function getStory(slug) {
  return STORIES.find((story) => story.slug === slug) ?? null;
}

export function getAthlete(slug) {
  return ATHLETES.find((athlete) => athlete.slug === slug) ?? null;
}

export function getStoryAthlete(story) {
  return story?.athlete ? getAthlete(story.athlete) : null;
}

/** Other stories, same discipline first, newest first inside a group. */
export function relatedStories(slug, limit = 3) {
  const story = getStory(slug);
  const others = STORIES.filter((item) => item.slug !== slug).sort((a, b) => {
    const own = Number(b.category === story?.category) - Number(a.category === story?.category);
    return own || b.date.localeCompare(a.date);
  });
  return others.slice(0, limit);
}

/** Stories for an athlete, padded with other field notes. */
export function storiesForAthlete(athleteSlug, limit = 3) {
  const own = STORIES.filter((story) => story.athlete === athleteSlug);
  const rest = STORIES.filter((story) => story.athlete !== athleteSlug);
  return [...own, ...rest].slice(0, limit);
}

/** Stories for an event's discipline, then the latest others. */
export function storiesForDiscipline(discipline, limit = 3) {
  const matching = STORIES.filter((story) => story.category === discipline);
  const others = STORIES.filter((story) => story.category !== discipline);
  return [...matching, ...others].slice(0, limit);
}

/**
 * The search index, built from the same six stories and six athletes.
 * No network request: the index is in the bundle, so it can never drift from
 * the content and the page renders during the prerender too.
 */
export function buildSearchIndex(t) {
  const stories = STORIES.map((story) => ({
    type: 'story',
    slug: story.slug,
    title: t(`${story.copy}.title`),
    summary: t(`${story.copy}.standfirst`),
    meta: `${t(`sprintB.disciplines.${story.category}.name`)} · ${story.minutes} ${t(
      'sprintF.common.minutes',
    )}`,
  }));

  const athletes = ATHLETES.map((athlete) => ({
    type: 'athlete',
    slug: athlete.slug,
    title: t(athleteNameKey(athlete)),
    summary: t(athleteIntroKey(athlete)),
    meta: `${t(`sprintB.disciplines.${athlete.discipline}.name`)} · ${t(
      `sprintF.countries.${athlete.country}`,
    )}`,
  }));

  return [...stories, ...athletes];
}

/** Reading time in the current language's body copy. */
export function readingTime(story, t) {
  return `${story.minutes} ${t('sprintF.common.minutes')}`;
}
