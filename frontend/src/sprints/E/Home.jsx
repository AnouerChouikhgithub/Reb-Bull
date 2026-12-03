import { useMemo, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import { EVENTS, formatEventStart } from '../../data/events';
import {
  ATHLETES,
  STORIES,
  athleteIntroKey,
  athleteNameKey,
  readingTime,
} from '../../data/editorial';
import Card from './Card';
import Rail from './Rail';
import LazyMount from './LazyMount';
import ResponsiveImage from './ResponsiveImage';
import VideoModal from './VideoModal';
import { CARD_SIZES, HERO, SCENES } from './images';
import { VIDEOS } from './data';
import './home.css';

// The rail is a selection, not the calendar: the three nearest upcoming
// gatherings. "View all" opens the full events hub on its own page.
const NEXT_EVENTS = EVENTS.filter((event) => event.tab === 'upcoming')
  .sort((first, second) => first.start.localeCompare(second.start))
  .slice(0, 3);

/**
 * Home: one hero image with a fixed scrim, then four editorial rails.
 * Everything below the hero is viewport-gated so the first paint only pays
 * for the hero. Story and athlete cards link to their pages — the same
 * records the search, related and event pages use.
 */
export default function Home() {
  const { t, language } = useI18n();
  const [activeVideo, setActiveVideo] = useState(null);

  const railCopy = useMemo(
    () => ({
      stories: {
        eyebrow: t('home.rail.stories.eyebrow'),
        title: t('home.rail.stories.title'),
      },
      events: {
        eyebrow: t('home.rail.events.eyebrow'),
        title: t('home.rail.events.title'),
      },
      athletes: {
        eyebrow: t('home.rail.athletes.eyebrow'),
        title: t('home.rail.athletes.title'),
      },
      videos: {
        eyebrow: t('home.rail.videos.eyebrow'),
        title: t('home.rail.videos.title'),
      },
    }),
    [t],
  );

  return (
    <>
      <section id="hero" className="home-hero" aria-labelledby="home-hero-title">
        <div className="home-hero__media">
          <ResponsiveImage
            image={HERO}
            alt={t('home.hero.imageAlt')}
            sizes="100vw"
            priority
          />
        </div>

        <div className="home-hero__inner">
          <p className="home-hero__eyebrow">
            <span className="home-hero__dot" aria-hidden="true" />
            {t('home.hero.eyebrow')}
          </p>
          <h1 id="home-hero-title" className="home-hero__title">
            {t('home.hero.title')}
          </h1>
          <p className="home-hero__lead">{t('home.hero.lead')}</p>
          <div className="home-hero__actions">
            <a className="home-hero__cta" href="#home-stories">
              {t('home.hero.cta')}
              <span aria-hidden="true">→</span>
            </a>
            <a
              className="home-hero__secondary"
              href={`/${language}/events`}
            >
              {t('home.rail.events.title')}
            </a>
            <p className="home-hero__meta">
              <span>{t('home.hero.category')}</span>
              <span aria-hidden="true">·</span>
              <span>{t('home.hero.readTime')}</span>
            </p>
          </div>
        </div>
      </section>

      <LazyMount minHeight="27rem">
        <Rail
          id="home-stories"
          eyebrow={railCopy.stories.eyebrow}
          title={railCopy.stories.title}
        >
          {STORIES.map((story) => (
            <Card
              key={story.slug}
              variant="story"
              image={story.image}
              imageAlt={t(story.coverAlt)}
              imageSizes={CARD_SIZES}
              eyebrow={t(`sprintB.disciplines.${story.category}.name`)}
              title={t(`${story.copy}.title`)}
              excerpt={t(`${story.copy}.standfirst`)}
              meta={readingTime(story, t)}
              href={`/${language}/story/${story.slug}`}
            />
          ))}
        </Rail>
      </LazyMount>

      <LazyMount minHeight="24rem">
        <Rail
          id="home-events"
          eyebrow={railCopy.events.eyebrow}
          title={railCopy.events.title}
          viewAllHref={`/${language}/events`}
        >
          {NEXT_EVENTS.map((event) => {
            const start = formatEventStart(event, language);
            return (
              <Card
                key={event.id}
                variant="event"
                date={{ day: start.day, month: start.month }}
                eyebrow={t(`sprintD.status.${event.status}`)}
                title={t(`sprintD.events.${event.id}.title`)}
                meta={t(`sprintD.cities.${event.city}`)}
                badge={t(`sprintD.disciplines.${event.discipline}`)}
                href={`/${language}/events/${event.id}`}
              />
            );
          })}
        </Rail>
      </LazyMount>

      <LazyMount minHeight="24rem">
        <Rail
          id="home-athletes"
          eyebrow={railCopy.athletes.eyebrow}
          title={railCopy.athletes.title}
        >
          {ATHLETES.map((athlete) => {
            const name = t(athleteNameKey(athlete));
            return (
              <Card
                key={athlete.slug}
                variant="athlete"
                image={athlete.image}
                imageAlt={t('sprintG.athletePortraitAlt').replace('{name}', name)}
                imageSizes={CARD_SIZES}
                eyebrow={t(`sprintB.disciplines.${athlete.discipline}.name`)}
                title={name}
                excerpt={t(athleteIntroKey(athlete))}
                meta={t(`sprintF.countries.${athlete.country}`)}
                href={`/${language}/athlete/${athlete.slug}`}
              />
            );
          })}
        </Rail>
      </LazyMount>

      <LazyMount minHeight="26rem">
        <Rail
          id="home-videos"
          eyebrow={railCopy.videos.eyebrow}
          title={railCopy.videos.title}
        >
          {VIDEOS.map((video) => (
            <Card
              key={video.id}
              variant="video"
              image={SCENES[video.scene]}
              imageAlt={t(`home.videos.${video.id}.alt`)}
              imageSizes={CARD_SIZES}
              eyebrow={t(`home.videos.${video.id}.category`)}
              title={t(`home.videos.${video.id}.title`)}
              meta={t(`home.videos.${video.id}.duration`)}
              onSelect={() =>
                setActiveVideo({ id: video.id, src: video.src, poster: SCENES[video.scene] })
              }
            />
          ))}
        </Rail>
      </LazyMount>

      {activeVideo && (
        <VideoModal video={activeVideo} onClose={() => setActiveVideo(null)} />
      )}
    </>
  );
}
