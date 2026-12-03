import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import { formatEventStart } from '../../data/events';
import { storiesForDiscipline } from '../../data/editorial';
import { SCENES } from '../E/images';
import ResponsiveImage from '../E/ResponsiveImage';
import StoryCard from '../F/StoryCard';
import EventStatus from './EventStatus';
import { EVENT_TABS } from './useEventRoute';
import { navigate } from '../../lib/router';

const RULE_NUMBERS = [1, 2, 3];
const FAQ_NUMBERS = [1, 2];

const EVENT_SCENES = {
  paragliding: 'ridge',
  paramotor: 'delta',
  aerobatics: 'cliffs',
  skydiving: 'murmuration',
  gliding: 'thermals',
  'drone-racing': 'summit',
};

/**
 * One event page: photo hero, date block, a status-driven demo action and the
 * Info / Rules / FAQ tabs. Tabs are keyboard-operable and their state lives in
 * the URL (/events/<id>/rules), so a tab can be shared.
 */
export default function EventPage({ event, tab }) {
  const { t, language, isRtl } = useI18n();
  const [showDemoNote, setShowDemoNote] = useState(false);
  const headingRef = useRef(null);
  const tabListRef = useRef(null);

  const title = t(`sprintD.events.${event.id}.title`);
  const description = t(`sprintD.events.${event.id}.description`);
  const date = useMemo(
    () => formatEventStart(event, language),
    [event, language],
  );
  const related = useMemo(() => storiesForDiscipline(event.discipline), [event.discipline]);
  const image = SCENES[EVENT_SCENES[event.discipline] ?? 'ridge'];

  useEffect(() => {
    setShowDemoNote(false);
  }, [event.id]);

  // A deep link should land on the event, not on the top of the whole page.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [event.id]);

  const selectTab = (nextTab) => {
    if (nextTab === tab) return;
    navigate(`/${language}/events/${event.id}/${nextTab}`);
  };

  const onTabsKeyDown = (keyboardEvent) => {
    const { key } = keyboardEvent;
    if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) {
      return;
    }
    keyboardEvent.preventDefault();

    let nextTab;
    if (key === 'Home') {
      nextTab = EVENT_TABS[0];
    } else if (key === 'End') {
      nextTab = EVENT_TABS[EVENT_TABS.length - 1];
    } else {
      const forward = isRtl
        ? key === 'ArrowLeft' || key === 'ArrowUp'
        : key === 'ArrowRight' || key === 'ArrowDown';
      const index = EVENT_TABS.indexOf(tab);
      const offset = forward ? 1 : -1;
      nextTab = EVENT_TABS[(index + offset + EVENT_TABS.length) % EVENT_TABS.length];
    }

    selectTab(nextTab);
  };

  return (
    <article className="event-page" aria-labelledby="event-title">
      <a className="event-page__back" href={`/${language}/events`}>
        <span aria-hidden="true">←</span>
        {t('sprintD.eventPage.back')}
      </a>

      <header className="event-hero">
        <div className="event-hero__art">
          <ResponsiveImage
            image={image}
            alt={t('sprintG.event.heroAlt').replace('{title}', title)}
            sizes="(min-width: 1024px) 60rem, 100vw"
            priority
          />
        </div>
        <div className="event-hero__body">
          <p className="event-hero__kicker">
            <span>{t(`sprintD.disciplines.${event.discipline}`)}</span>
            <span aria-hidden="true">·</span>
            <span>{t(`sprintD.cities.${event.city}`)}</span>
            <span className="event-hero__kickerNote">{t('sprintD.eventPage.kicker')}</span>
          </p>
          <h3 id="event-title" ref={headingRef} tabIndex={-1} className="event-hero__title">
            {title}
          </h3>
          <p className="event-hero__description">{description}</p>
        </div>
      </header>

      <div className="event-details">
        <div className="event-date">
          <span className="event-date__number" aria-hidden="true">
            {date.day}
          </span>
          <div className="event-date__text">
            <p className="event-date__full">
              <time dateTime={event.start}>{date.full}</time>
            </p>
            <p className="event-date__time">
              {date.time} <span aria-hidden="true">·</span> {event.timeZone}
            </p>
          </div>
        </div>

        <div className="event-actions">
          <EventStatus status={event.status} />
          <button
            type="button"
            className="event-action"
            onClick={() => setShowDemoNote(true)}
          >
            {t(`sprintD.actions.${event.status}`)}
          </button>
        </div>
      </div>

      {showDemoNote && (
        <p className="event-demo" role="status">
          {t('sprintD.eventPage.demoNote')}
        </p>
      )}

      <div className="event-tabs">
        <div
          ref={tabListRef}
          className="event-tabs__list"
          role="tablist"
          aria-label={t('sprintD.eventPage.tabsLabel')}
          tabIndex={-1}
          onKeyDown={onTabsKeyDown}
        >
          {EVENT_TABS.map((value) => (
            <button
              key={value}
              id={`event-tab-${value}`}
              type="button"
              role="tab"
              className="event-tabs__tab"
              aria-selected={tab === value}
              aria-controls={`event-panel-${value}`}
              tabIndex={tab === value ? 0 : -1}
              onClick={() => selectTab(value)}
            >
              {t(`sprintD.eventPage.${value}`)}
            </button>
          ))}
        </div>

        <div
          id={`event-panel-${tab}`}
          className="event-tabs__panel"
          role="tabpanel"
          aria-labelledby={`event-tab-${tab}`}
          tabIndex={0}
        >
          {tab === 'info' && (
            <>
              <h4 className="event-tabs__heading">{t('sprintD.eventPage.infoHeading')}</h4>
              <p>{t(`sprintD.events.${event.id}.info`)}</p>
            </>
          )}

          {tab === 'rules' && (
            <>
              <h4 className="event-tabs__heading">{t('sprintD.eventPage.rulesHeading')}</h4>
              <p>{t(`sprintD.rules.${event.discipline}.intro`)}</p>
              <ol className="event-rules">
                {RULE_NUMBERS.map((number) => (
                  <li key={number}>{t(`sprintD.rules.${event.discipline}.r${number}`)}</li>
                ))}
              </ol>
            </>
          )}

          {tab === 'faq' && (
            <>
              <h4 className="event-tabs__heading">{t('sprintD.eventPage.faqHeading')}</h4>
              <dl className="event-faq">
                {FAQ_NUMBERS.map((number) => (
                  <div key={number} className="event-faq__item">
                    <dt>{t(`sprintD.faq.${event.discipline}.q${number}`)}</dt>
                    <dd>{t(`sprintD.faq.${event.discipline}.a${number}`)}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </div>
      </div>

      <section className="event-related" aria-labelledby="event-related-title">
        <h4 id="event-related-title" className="event-related__title">
          {t('sprintD.eventPage.relatedHeading')}
        </h4>
        <ul className="se-card-grid">
          {related.map((story) => (
            <StoryCard key={story.slug} story={story} />
          ))}
        </ul>
      </section>
    </article>
  );
}
