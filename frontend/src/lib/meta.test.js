import { describe, expect, it } from 'vitest';
import { applyMeta, routeMeta } from './meta';
import { getAthlete, getStory } from '../data/editorial';
import { findEvent } from '../data/events';

const t = (key) => `T:${key}`;

describe('route metadata', () => {
  it('gives the home page a canonical and a website record', () => {
    const meta = routeMeta({ name: 'home', language: 'en' }, t);
    expect(meta.canonical).toBe('/en/');
    expect(meta.type).toBe('website');
    expect(meta.jsonLd['@type']).toBe('WebSite');
    expect(meta.alternates.map((alternate) => alternate.language)).toEqual(['en', 'fr', 'ar']);
  });

  it('gives a story its own title, description, canonical and Article record', () => {
    const story = getStory('the-quiet-line');
    const meta = routeMeta(
      { name: 'story', language: 'fr', slug: story.slug },
      t,
      { story, athlete: getAthlete(story.athlete) },
    );
    expect(meta.canonical).toBe('/fr/story/the-quiet-line');
    expect(meta.type).toBe('article');
    expect(meta.title).toContain('T:sprintF.stories.the-quiet-line.title');
    expect(meta.description.length).toBeGreaterThan(0);
    expect(meta.description.length).toBeLessThanOrEqual(155);
    expect(meta.jsonLd['@type']).toBe('Article');
    expect(meta.image).toBe('/og-cover.jpg');
  });

  it('gives an athlete a profile and an event an Event record', () => {
    const athlete = getAthlete('nour');
    const athleteMeta = routeMeta(
      { name: 'athlete', language: 'ar', slug: athlete.slug },
      t,
      { athlete },
    );
    expect(athleteMeta.canonical).toBe('/ar/athlete/nour');
    expect(athleteMeta.jsonLd['@type']).toBe('Person');
    expect(athleteMeta.title).toContain('T:home.athletes.nour.name');

    const event = findEvent('thermal-cup');
    const eventMeta = routeMeta(
      { name: 'event', language: 'en', eventId: event.id, tab: 'info' },
      t,
      { event },
    );
    expect(eventMeta.canonical).toBe('/en/events/thermal-cup');
    expect(eventMeta.jsonLd['@type']).toBe('Event');
    expect(eventMeta.jsonLd.startDate).toBe(event.start);
  });

  it('writes the tags into the document', () => {
    const meta = routeMeta({ name: 'search', language: 'en' }, t);
    applyMeta(meta);

    expect(document.title).toBe(meta.title);
    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      meta.canonical,
    );
    expect(document.querySelector('meta[property="og:image"]')).toHaveAttribute(
      'content',
      '/og-cover.jpg',
    );
    expect(document.getElementById('route-jsonld')).toBeTruthy();
  });
});
