// Prerender entry: the same shell and pages, rendered to static HTML.
//
// The browser build keeps lazy route chunks; this entry imports the pages
// directly so a static page has its real content before any JavaScript runs.
// DOM globals are stubbed by scripts/prerender.mjs before this module loads.
import { renderToStaticMarkup } from 'react-dom/server';
import AppShell from './AppShell';
import StoryPage from './sprints/F/StoryPage';
import AthletePage from './sprints/F/AthletePage';
import SearchPage from './sprints/F/SearchPage';
import ContactPage from './sprints/F/ContactPage';
import PrivacyPage from './sprints/F/PrivacyPage';
import { I18nProvider } from './i18n/I18nProvider';
import { ThemeProvider } from './theme/ThemeProvider';
import { STORIES, ATHLETES, getStory, getAthlete } from './data/editorial';
import { EVENTS, EVENT_TABS, findEvent } from './data/events';
import { SUPPORTED_LANGUAGES } from './i18n/languageRoutes';
import { routeMeta, metaHtml } from './lib/meta';
import { routePath } from './lib/router';

export { routeMeta, metaHtml, routePath };

const PAGES = {
  story: StoryPage,
  athlete: AthletePage,
  search: SearchPage,
  contact: ContactPage,
  privacy: PrivacyPage,
};

/** Every route that gets a static page. */
export function prerenderRoutes() {
  const routes = [];
  for (const language of SUPPORTED_LANGUAGES) {
    routes.push({ name: 'home', language });
    routes.push({ name: 'events', language });
    routes.push({ name: 'search', language });
    routes.push({ name: 'contact', language });
    routes.push({ name: 'privacy', language });
    for (const story of STORIES) {
      routes.push({ name: 'story', language, slug: story.slug });
    }
    for (const athlete of ATHLETES) {
      routes.push({ name: 'athlete', language, slug: athlete.slug });
    }
    for (const event of EVENTS) {
      for (const tab of EVENT_TABS) {
        routes.push({ name: 'event', language, eventId: event.id, tab });
      }
    }
  }
  return routes;
}

export function renderRoute(route) {
  return renderToStaticMarkup(
    <ThemeProvider>
      <I18nProvider initialLanguage={route.language}>
        <AppShell route={route} pages={PAGES} eager />
      </I18nProvider>
    </ThemeProvider>,
  );
}

export function routeData(route) {
  if (route.name === 'story') {
    const story = getStory(route.slug);
    return { story, athlete: story?.athlete ? getAthlete(story.athlete) : null };
  }
  if (route.name === 'athlete') return { athlete: getAthlete(route.slug) };
  if (route.name === 'event') return { event: findEvent(route.eventId) };
  return {};
}
