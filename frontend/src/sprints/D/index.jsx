import { useMemo, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import {
  EVENTS,
  EVENT_CITIES,
  EVENT_DISCIPLINES,
  formatEventStart,
  findEvent,
} from '../../data/events';
import EventStatus from './EventStatus';
import EventPage from './EventPage';
import './events.css';

const HUB_TABS = ['upcoming', 'past'];
const DAY = 24 * 60 * 60 * 1000;
// Captured once when the bundle loads, so rendering stays a pure function.
const PAGE_LOADED_AT = Date.now();
const TIMEFRAMES = {
  upcoming: ['all', 'next30', 'next90'],
  past: ['all', 'last30', 'last90'],
};

function FilterChip({ active, children, onClick }) {
  return (
    <button
      type="button"
      className="events__chip"
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/**
 * Events hub: one entry point per page, with the filters in a compact bar
 * beside the results. Discipline and city are two selects and "when" is four
 * chips, so the first event card stays above the fold at 1440×900.
 */
function EventsHub() {
  const { t, language, isRtl } = useI18n();
  const [hubTab, setHubTab] = useState('upcoming');
  const [discipline, setDiscipline] = useState('all');
  const [city, setCity] = useState('all');
  const [timeframe, setTimeframe] = useState('all');
  const tabRefs = useRef({});

  const visible = useMemo(() => {
    return EVENTS.filter((event) => {
      if (event.tab !== hubTab) return false;
      if (discipline !== 'all' && event.discipline !== discipline) return false;
      if (city !== 'all' && event.city !== city) return false;
      if (timeframe !== 'all') {
        const distance = new Date(event.start).getTime() - PAGE_LOADED_AT;
        if (timeframe === 'next30' && (distance < 0 || distance > 30 * DAY)) return false;
        if (timeframe === 'next90' && (distance < 0 || distance > 90 * DAY)) return false;
        if (timeframe === 'last30' && (distance > 0 || distance < -30 * DAY)) return false;
        if (timeframe === 'last90' && (distance > 0 || distance < -90 * DAY)) return false;
      }
      return true;
    }).sort((first, second) => (
      hubTab === 'upcoming'
        ? first.start.localeCompare(second.start)
        : second.start.localeCompare(first.start)
    ));
  }, [hubTab, discipline, city, timeframe]);

  const hasFilters = discipline !== 'all' || city !== 'all' || timeframe !== 'all';
  const count = visible.length;
  const formattedCount = new Intl.NumberFormat(language).format(count);

  const clearFilters = () => {
    setDiscipline('all');
    setCity('all');
    setTimeframe('all');
  };

  const changeTab = (nextTab) => {
    setHubTab(nextTab);
    setTimeframe('all');
  };

  const onTabsKeyDown = (keyboardEvent) => {
    const { key } = keyboardEvent;
    if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) {
      return;
    }
    keyboardEvent.preventDefault();
    let nextTab = hubTab;
    if (key === 'Home') {
      nextTab = HUB_TABS[0];
    } else if (key === 'End') {
      nextTab = HUB_TABS[1];
    } else {
      const forward = isRtl
        ? key === 'ArrowLeft' || key === 'ArrowUp'
        : key === 'ArrowRight' || key === 'ArrowDown';
      const index = HUB_TABS.indexOf(hubTab);
      nextTab = HUB_TABS[(index + (forward ? 1 : -1) + HUB_TABS.length) % HUB_TABS.length];
    }
    changeTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  };

  const countLabel = count === 0
    ? t('sprintD.resultsNone')
    : count === 1
      ? t('sprintD.resultsCountOne')
      : t('sprintD.resultsCount').replace('{count}', formattedCount);

  return (
    <>
      <div className="events__head">
        <div
          className="events__tabs"
          role="tablist"
          aria-label={t('sprintD.tabsLabel')}
          tabIndex={-1}
          onKeyDown={onTabsKeyDown}
        >
          {HUB_TABS.map((value) => (
            <button
              key={value}
              ref={(element) => {
                tabRefs.current[value] = element;
              }}
              id={`events-tab-${value}`}
              type="button"
              role="tab"
              className="events__tab"
              aria-selected={hubTab === value}
              aria-controls="events-results"
              tabIndex={hubTab === value ? 0 : -1}
              onClick={() => changeTab(value)}
            >
              {t(`sprintD.tabs.${value}`)}
            </button>
          ))}
        </div>

        <p className="events__count" role="status" aria-live="polite">
          {countLabel}
        </p>
      </div>

      <div className="events__filters" role="group" aria-label={t('sprintD.filtersLabel')}>
        <label className="events__field" htmlFor="events-discipline">
          <span className="events__legend">{t('sprintD.disciplineLegend')}</span>
          <span className="events__select-wrap">
            <select
              id="events-discipline"
              className="events__select"
              value={discipline}
              onChange={(event) => setDiscipline(event.target.value)}
            >
              <option value="all">{t('sprintD.allDisciplines')}</option>
              {EVENT_DISCIPLINES.map((value) => (
                <option key={value} value={value}>
                  {t(`sprintD.disciplines.${value}`)}
                </option>
              ))}
            </select>
          </span>
        </label>

        <label className="events__field" htmlFor="events-city">
          <span className="events__legend">{t('sprintD.cityLegend')}</span>
          <span className="events__select-wrap">
            <select
              id="events-city"
              className="events__select"
              value={city}
              onChange={(event) => setCity(event.target.value)}
            >
              <option value="all">{t('sprintD.allCities')}</option>
              {EVENT_CITIES.map((value) => (
                <option key={value} value={value}>
                  {t(`sprintD.cities.${value}`)}
                </option>
              ))}
            </select>
          </span>
        </label>

        <div className="events__group" role="group" aria-labelledby="events-time-legend">
          <p id="events-time-legend" className="events__legend">
            {t('sprintD.whenLegend')}
          </p>
          <div className="events__chips">
            {TIMEFRAMES[hubTab].map((value) => (
              <FilterChip
                key={value}
                active={timeframe === value}
                onClick={() => setTimeframe(value)}
              >
                {t(`sprintD.timeframe.${value}`)}
              </FilterChip>
            ))}
          </div>
        </div>

        {hasFilters && (
          <button type="button" className="events__clear" onClick={clearFilters}>
            {t('sprintD.clearFilters')}
          </button>
        )}
      </div>

      <div
        id="events-results"
        role="tabpanel"
        aria-labelledby={`events-tab-${hubTab}`}
      >
        <ul className="events__grid">
        {visible.map((event) => {
          const eventDate = formatEventStart(event, language);
          return (
            <li key={event.id}>
              <a className="event-card" href={`/${language}/events/${event.id}`}>
                <time className="event-card__date" dateTime={event.start}>
                  <span className="event-card__day">{eventDate.day}</span>
                  <span className="event-card__month">{eventDate.month}</span>
                  <span className="sr-only">{eventDate.full}</span>
                </time>
                <div className="event-card__body">
                  <h3 className="event-card__title">
                    {t(`sprintD.events.${event.id}.title`)}
                  </h3>
                  <p className="event-card__meta">
                    <span>{t(`sprintD.cities.${event.city}`)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t(`sprintD.disciplines.${event.discipline}`)}</span>
                  </p>
                  <EventStatus status={event.status} />
                </div>
              </a>
            </li>
          );
        })}
        </ul>
      </div>

      {count === 0 && (
        <div className="events__empty">
          <h3 className="events__emptyTitle">{t('sprintD.emptyTitle')}</h3>
          <p>{t('sprintD.emptyBody')}</p>
          <button type="button" className="events__clear" onClick={clearFilters}>
            {t('sprintD.clearFilters')}
          </button>
        </div>
      )}
    </>
  );
}

/** Events: the hub at /<lang>/events, the event page at /<lang>/events/<id>. */
export default function Events({ route }) {
  const { t } = useI18n();
  const isEvent = route?.name === 'event';
  const event = isEvent ? findEvent(route.eventId) : null;

  return (
    <section id="events" className="events" aria-labelledby="events-title">
      <div className="container">
        <header className="events__header">
          <p className="events__eyebrow">{t('sprintD.eyebrow')}</p>
          <h2 id="events-title" className="events__title">
            {t('sprintD.title')}
          </h2>
          <p className="events__intro">{t('sprintD.intro')}</p>
        </header>

        {isEvent && !event && (
          <div className="events__empty">
            <h3 className="events__emptyTitle">{t('sprintD.eventPage.notFound')}</h3>
            <a className="events__clear" href={`/${route.language}/events`}>
              {t('sprintD.eventPage.back')}
            </a>
          </div>
        )}

        {event && <EventPage event={event} tab={route.tab} />}
        {!isEvent && <EventsHub />}
      </div>
    </section>
  );
}
