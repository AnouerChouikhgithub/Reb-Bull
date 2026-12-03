import { useI18n } from '../../i18n/I18nProvider';
import {
  athleteBaseKey,
  athleteIntroKey,
  athleteNameKey,
  getAthlete,
  storiesForAthlete,
} from '../../data/editorial';
import ResponsiveImage from '../E/ResponsiveImage';
import AthleteChart from './AthleteChart';
import NotFound from './NotFound';
import StoryCard from './StoryCard';
import './editorial.css';

export default function AthletePage({ slug }) {
  const { t } = useI18n();
  const athlete = getAthlete(slug);

  if (!athlete) return <NotFound />;

  const name = t(athleteNameKey(athlete));
  const discipline = t(`sprintB.disciplines.${athlete.discipline}.name`);
  const country = t(`sprintF.countries.${athlete.country}`);
  const facts = [
    { id: 'discipline', label: t('sprintF.athlete.factDiscipline'), value: discipline },
    { id: 'country', label: t('sprintF.athlete.factCountry'), value: country },
    { id: 'base', label: t('sprintF.athlete.factBase'), value: t(athleteBaseKey(athlete)) },
    { id: 'since', label: t('sprintF.athlete.factSince'), value: athlete.since },
  ];
  const rail = storiesForAthlete(athlete.slug, 3);

  return (
    <article className="se-athlete">
      <header className="se-athlete__header sa-container">
        <div className="se-athlete__portrait">
          <ResponsiveImage
            image={athlete.image}
            alt={t('sprintG.athletePortraitAlt').replace('{name}', name)}
            sizes="(min-width: 1024px) 28rem, 92vw"
            priority
          />
        </div>

        <div className="se-athlete__inner">
          <p className="se-eyebrow">{t('sprintF.athlete.eyebrow')}</p>
          <h1 className="se-athlete__name">{name}</h1>
          <p className="se-athlete__intro">{t(athleteIntroKey(athlete))}</p>

          <ul className="se-athlete__tags" aria-label={t('sprintF.athlete.eyebrow')}>
            <li className="se-athlete__tag">{discipline}</li>
            <li className="se-athlete__tag">{country}</li>
          </ul>

          <dl className="se-facts">
            {facts.map((fact) => (
              <div className="se-facts__row" key={fact.id}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>

          <p className="se-athlete__note">{t('sprintF.athlete.fictionalNote')}</p>
        </div>
      </header>

      <div className="sa-container">
        <AthleteChart athlete={athlete} name={name} />
      </div>

      <section className="se-athlete__rail sa-container" aria-labelledby="se-athlete-rail-title">
        <div className="se-story__related-head">
          <h2 id="se-athlete-rail-title" className="se-section-title">
            {t('sprintF.athlete.railTitle')}
          </h2>
          <p className="se-section-intro">{t('sprintF.athlete.railIntro')}</p>
        </div>
        <ul className="se-card-grid">
          {rail.map((story) => (
            <StoryCard key={story.slug} story={story} />
          ))}
        </ul>
      </section>
    </article>
  );
}
