import { useI18n } from '../../i18n/I18nProvider';
import './editorial.css';

export default function NotFound() {
  const { t, language } = useI18n();

  return (
    <section className="se-empty sa-container" aria-labelledby="se-not-found-title">
      <p className="se-eyebrow">404</p>
      <h1 id="se-not-found-title" className="se-empty__title">
        {t('sprintF.common.notFoundTitle')}
      </h1>
      <p className="se-empty__body">{t('sprintF.common.notFoundBody')}</p>
      <div className="se-empty__actions">
        <a className="sa-button" href={`/${language}/`}>
          {t('sprintF.common.notFoundAction')}
        </a>
        <a className="se-empty__search" href={`/${language}/search`}>
          {t('sprintF.search.title')}
        </a>
      </div>
    </section>
  );
}
