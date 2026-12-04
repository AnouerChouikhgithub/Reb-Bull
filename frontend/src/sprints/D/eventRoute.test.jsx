// Regression coverage for H1 in AUDIT.md: the events hub rendered on every
// /events/<id> route because SprintD dropped the `route` prop. These tests go
// through AppShell / renderRoute, the same path the prerender uses, so a
// dropped prop or a wrong tab cannot pass unnoticed.
import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { renderRoute } from '../../entry-server';
import AppShell from '../../AppShell';
import { I18nProvider } from '../../i18n/I18nProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { EVENTS, EVENT_TABS } from '../../data/events';
import { SUPPORTED_LANGUAGES } from '../../i18n/languageRoutes';
import en from '../../i18n/en.json';
import fr from '../../i18n/fr.json';
import ar from '../../i18n/ar.json';

const partModules = import.meta.glob('../../i18n/parts/*.json', { eager: true });
const CORE = { en, fr, ar };

function dictionaries(language) {
  const merged = { ...CORE[language] };
  for (const [path, module] of Object.entries(partModules)) {
    const match = path.match(/\/parts\/([^.]+)\.([a-z]{2})\.json$/);
    if (!match || match[2] !== language) continue;
    Object.assign(merged, module?.default ?? module ?? {});
  }
  return merged;
}

const DICTIONARIES = Object.fromEntries(
  SUPPORTED_LANGUAGES.map((language) => [language, dictionaries(language)]),
);

const read = (dictionary, key) => key.split('.').reduce((value, part) => value?.[part], dictionary);

function translator(language) {
  return (key) => read(DICTIONARIES[language], key) ?? key;
}
const RAW_KEY = /\b(?:sprint[A-G]|home|gallery|story|a11y)\.[A-Za-z0-9_.]+/;

// Same escaping React uses for text nodes, so translated titles with an
// apostrophe ("Coupe de l'arène…") can be matched against the markup.
const escapeText = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');

const TAB_PANEL = {
  info: 'event-tabs__heading',
  rules: 'event-rules',
  faq: 'event-faq',
};

describe('event routes through AppShell', () => {
  it('renders the event itself, and the requested tab, for every event, tab and language', () => {
    for (const language of SUPPORTED_LANGUAGES) {
      const t = translator(language);
      for (const event of EVENTS) {
        for (const tab of EVENT_TABS) {
          const route = { name: 'event', language, eventId: event.id, tab };
          const html = renderRoute(route);
          const where = `${language} ${event.id} ${tab}`;

          expect(html, where).toContain('class="event-hero"');
          expect(html, where).toContain(`id="event-panel-${tab}"`);
          expect(html, where).toMatch(new RegExp(`id="event-tab-${tab}"[^>]*aria-selected="true"`));
          expect(html, where).toContain(TAB_PANEL[tab]);
          expect(html, where).toContain(escapeText(t(`sprintD.events.${event.id}.title`)));
          expect(html, where).not.toContain('events__grid');
          expect(html, where).not.toMatch(RAW_KEY);
        }
      }
    }
  });

  it('keeps the hub at /<lang>/events', () => {
    for (const language of SUPPORTED_LANGUAGES) {
      const html = renderRoute({ name: 'events', language });
      expect(html).toContain('events__grid');
      expect(html).toContain('id="events-tab-upcoming"');
      expect(html).not.toContain('event-hero');
      expect(html).not.toMatch(RAW_KEY);
    }
  });

  it('shows the not-found block for an unknown event id', () => {
    const html = renderRoute({
      name: 'event',
      language: 'fr',
      eventId: 'no-such-event',
      tab: 'info',
    });
    expect(html).toContain(translator('fr')('sprintD.eventPage.notFound'));
    expect(html).not.toContain('event-hero');
    expect(html).not.toContain('events__grid');
  });

  it('navigates to the tab URL when a tab is clicked', () => {
    const route = { name: 'event', language: 'en', eventId: 'thermal-cup', tab: 'info' };
    const view = render(
      <ThemeProvider>
        <I18nProvider initialLanguage="en">
          <AppShell route={route} eager />
        </I18nProvider>
      </ThemeProvider>,
    );

    const rules = view.getByRole('tab', { name: 'Rules' });
    fireEvent.click(rules);
    expect(window.location.pathname).toBe('/en/events/thermal-cup/rules');

    fireEvent.click(view.getByRole('tab', { name: 'FAQ' }));
    expect(window.location.pathname).toBe('/en/events/thermal-cup/faq');
  });
});
