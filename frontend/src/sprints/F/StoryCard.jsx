import { useI18n } from '../../i18n/I18nProvider';
import { readingTime } from '../../data/editorial';
import ResponsiveImage from '../E/ResponsiveImage';

/** Related-story card: image, discipline, title, reading time. */
export default function StoryCard({ story }) {
  const { t, language } = useI18n();

  return (
    <li className="se-card">
      <a className="se-card__link" href={`/${language}/story/${story.slug}`}>
        <span className="se-card__media">
          <ResponsiveImage
            image={story.image}
            alt=""
            sizes="(min-width: 1024px) 24rem, (min-width: 640px) 45vw, 92vw"
          />
        </span>
        <span className="se-card__kicker">
          {t(`sprintB.disciplines.${story.category}.name`)}
        </span>
        <span className="se-card__title">{t(`${story.copy}.title`)}</span>
        <span className="se-card__meta">{readingTime(story, t)}</span>
        <span className="se-card__cta" aria-hidden="true">&#8594;</span>
      </a>
    </li>
  );
}
