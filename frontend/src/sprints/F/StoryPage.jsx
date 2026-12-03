import { useEffect, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import { getStory, getStoryAthlete, relatedStories } from '../../data/editorial';
import ResponsiveImage from '../E/ResponsiveImage';
import NotFound from './NotFound';
import ShareRow from './ShareRow';
import StoryCard from './StoryCard';
import './editorial.css';

const PARAGRAPHS = ['p1', 'p2', 'p3', 'p4', 'p5'];
const FIGURE_AFTER = 'p2';

function formatDate(value, language) {
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  try {
    return date.toLocaleDateString(language, { year: 'numeric', month: 'long', day: 'numeric' });
  } catch {
    return value;
  }
}

function useReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const root = document.documentElement;
      const max = root.scrollHeight - root.clientHeight;
      const next = max > 0 ? (root.scrollTop / max) * 100 : 0;
      setProgress(Math.min(100, Math.max(0, Math.round(next))));
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return progress;
}

/**
 * Story page: a full-bleed hero, then the reading column, one inline figure,
 * a share row and three related notes. Every story on the site opens here —
 * there is no story modal and no second story set.
 */
export default function StoryPage({ slug }) {
  const { t, language } = useI18n();
  const story = getStory(slug);
  const progress = useReadingProgress();

  if (!story) return <NotFound />;

  const athlete = getStoryAthlete(story);
  const related = relatedStories(story.slug, 3);
  const path = `/${language}/story/${story.slug}`;
  const title = t(`${story.copy}.title`);
  const category = t(`sprintB.disciplines.${story.category}.name`);

  return (
    <article className="se-story">
      <div
        className="se-progress"
        role="progressbar"
        aria-label={t('sprintF.story.progressLabel')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
      >
        <span className="se-progress__fill" style={{ inlineSize: `${progress}%` }} />
      </div>

      <figure className="se-story__hero">
        <ResponsiveImage image={story.image} alt="" sizes="100vw" priority />
      </figure>

      <header className="se-story__header sa-container">
        <div className="se-story__header-inner">
          <p className="se-eyebrow">
            <a href={`/${language}/#gallery`}>{t('sprintF.story.eyebrow')}</a>
            <span aria-hidden="true"> · </span>
            {category}
          </p>
          <h1 className="se-story__title">{title}</h1>
          <p className="se-story__standfirst">{t(`${story.copy}.standfirst`)}</p>

          <p className="se-story__meta">
            <span className="sa-visually-hidden">{t('sprintF.story.published')} </span>
            <time dateTime={story.date}>{formatDate(story.date, language)}</time>
            <span aria-hidden="true">·</span>
            <span>{story.minutes} {t('sprintF.common.minutes')}</span>
            {athlete && (
              <>
                <span aria-hidden="true">·</span>
                <a className="se-story__athlete" href={`/${language}/athlete/${athlete.slug}`}>
                  {t('sprintF.story.athleteLink')} — {t(`${athlete.copy}.name`)}
                </a>
              </>
            )}
          </p>
        </div>
      </header>

      <div className="se-story__body sa-container">
        <div className="se-story__measure">
          {PARAGRAPHS.map((paragraph) => (
            <div key={paragraph} className="se-story__part">
              <p>{t(`${story.copy}.body.${paragraph}`)}</p>
              {paragraph === FIGURE_AFTER && (
                <figure className="se-story__figure">
                  <ResponsiveImage
                    image={story.image}
                    alt={t('sprintG.storyFigureAlt')}
                    sizes="(min-width: 1024px) 40rem, 92vw"
                  />
                  <figcaption>{t('sprintG.storyFigureCaption')}</figcaption>
                </figure>
              )}
            </div>
          ))}
        </div>

        <ShareRow path={path} title={title} />
      </div>

      <section className="se-story__related sa-container" aria-labelledby="se-related-title">
        <div className="se-story__related-head">
          <h2 id="se-related-title" className="se-section-title">
            {t('sprintF.story.relatedTitle')}
          </h2>
          <p className="se-section-intro">{t('sprintF.story.relatedIntro')}</p>
        </div>
        <ul className="se-card-grid">
          {related.map((item) => (
            <StoryCard key={item.slug} story={item} />
          ))}
        </ul>
      </section>
    </article>
  );
}
