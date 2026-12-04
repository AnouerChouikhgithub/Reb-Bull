import { Suspense, lazy, useEffect, useMemo, useRef } from 'react';
import { useI18n } from './i18n/I18nProvider';
import SprintB from './components/SprintB';
import SprintC from './components/SprintC';
import SprintD from './components/SprintD';
import { Home } from './sprints/E';
import { SiteFooter, SiteHeader } from './sprints/A';
import NotFound from './sprints/F/NotFound';
import { getAthlete, getStory } from './data/editorial';
import { findEvent } from './data/events';
import { applyMeta, routeMeta } from './lib/meta';
import { scrollToHash } from './lib/router';

const LazyStoryPage = lazy(() => import('./sprints/F/StoryPage'));
const LazyAthletePage = lazy(() => import('./sprints/F/AthletePage'));
const LazySearchPage = lazy(() => import('./sprints/F/SearchPage'));
const LazyContactPage = lazy(() => import('./sprints/F/ContactPage'));
const LazyPrivacyPage = lazy(() => import('./sprints/F/PrivacyPage'));

const LAZY_PAGES = {
  story: LazyStoryPage,
  athlete: LazyAthletePage,
  search: LazySearchPage,
  contact: LazyContactPage,
  privacy: LazyPrivacyPage,
};

/**
 * The page for a route. `pages` is injected so the browser can use lazy
 * chunks while the prerender passes the same components already loaded.
 */
export function RouteContent({ route, pages }) {
  if (route.name === 'home') {
    return (
      <>
        <Home />
        <SprintB />
        <SprintC />
      </>
    );
  }
  if (route.name === 'events' || route.name === 'event') {
    return <SprintD route={route} />;
  }
  if (route.name === 'story') {
    const Page = pages.story;
    return <Page slug={route.slug} />;
  }
  if (route.name === 'athlete') {
    const Page = pages.athlete;
    return <Page slug={route.slug} />;
  }
  if (route.name === 'search') {
    const Page = pages.search;
    return <Page />;
  }
  if (route.name === 'contact') {
    const Page = pages.contact;
    return <Page />;
  }
  if (route.name === 'privacy') {
    const Page = pages.privacy;
    return <Page />;
  }
  return <NotFound />;
}

export default function AppShell({ route, pages = LAZY_PAGES, eager = false }) {
  const { t } = useI18n();
  const lastPage = useRef(null);

  const data = useMemo(() => {
    if (route.name === 'story') {
      const story = getStory(route.slug);
      return { story, athlete: story?.athlete ? getAthlete(story.athlete) : null };
    }
    if (route.name === 'athlete') return { athlete: getAthlete(route.slug) };
    if (route.name === 'event') return { event: findEvent(route.eventId) };
    return {};
  }, [route]);

  // Per-route title, description, canonical, OG/Twitter and JSON-LD.
  useEffect(() => {
    applyMeta(routeMeta(route, t, data));
  }, [route, t, data]);

  // A page starts at the top; an anchor link lands on its section. A language
  // switch keeps the same page, so it keeps the reader's place too.
  useEffect(() => {
    const hash = window.location.hash;
    const key = [route.name, route.slug, route.eventId, route.tab, hash].join('|');
    const lastRoute = lastPage.current;
    lastPage.current = { key, language: route.language };
    if (lastRoute && lastRoute.key === key && lastRoute.language !== route.language) return;
    scrollToHash(hash, { smooth: hash !== '' });
  }, [route]);

  // Lazy sections changing height (anchor jumps, scroll restoration) must not
  // move the section the visitor asked for.
  useEffect(() => {
    const onMounted = () => {
      if (window.location.hash) scrollToHash(window.location.hash);
    };
    window.addEventListener('lazymount', onMounted);
    return () => window.removeEventListener('lazymount', onMounted);
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">{t('a11y.skipToContent')}</a>
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        {eager ? (
          <RouteContent route={route} pages={pages} />
        ) : (
          <Suspense
            fallback={(
              <p className="sa-container se-route-loading" role="status">
                {t('sprintF.common.loading')}
              </p>
            )}
          >
            <RouteContent route={route} pages={pages} />
          </Suspense>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
