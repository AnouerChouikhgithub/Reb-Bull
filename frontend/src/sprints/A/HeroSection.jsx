import { useI18n } from '../../i18n/I18nProvider';
import Wings from './Wings';

const FACTS = ['fact1', 'fact2', 'fact3'];

export default function HeroSection() {
  const { t } = useI18n();

  return (
    <section id="hero" className="sa-hero" aria-labelledby="sa-hero-title">
      <div className="sa-container sa-hero__inner">
        <div className="sa-hero__copy">
          <p className="sa-hero__eyebrow">
            <span className="sa-hero__spark" aria-hidden="true" />
            {t('sprintA.hero.eyebrow')}
          </p>

          <h1 id="sa-hero-title" className="sa-hero__title">
            {t('sprintA.hero.title')}
          </h1>

          <p className="sa-hero__lead">{t('sprintA.hero.lead')}</p>

          <ul className="sa-hero__facts">
            {FACTS.map((key) => (
              <li key={key} className="sa-hero__fact">
                {t(`sprintA.hero.${key}`)}
              </li>
            ))}
          </ul>

          <a className="sa-button" href="#mentions">
            {t('sprintA.hero.cta')}
          </a>
        </div>

        <div className="sa-hero__art">
          <Wings />
        </div>
      </div>
    </section>
  );
}
