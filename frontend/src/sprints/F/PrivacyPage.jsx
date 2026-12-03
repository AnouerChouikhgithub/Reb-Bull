import { useI18n } from '../../i18n/I18nProvider';
import './editorial.css';

const SECTIONS = ['data', 'cookies', 'credit', 'contact'];

/**
 * Privacy, cookies and credits. The contact form collects a name and an email,
 * so the site needs a page that says what happens to them — even when the
 * answer is "nothing leaves this project".
 */
export default function PrivacyPage() {
  const { t, language } = useI18n();

  return (
    <section className="se-legal sa-container" aria-labelledby="se-legal-title">
      <p className="se-eyebrow">{t('sprintG.privacy.eyebrow')}</p>
      <h1 id="se-legal-title" className="se-legal__title">{t('sprintG.privacy.title')}</h1>
      <p className="se-legal__intro">{t('sprintG.privacy.intro')}</p>
      <p className="se-legal__updated">{t('sprintG.privacy.updated')}</p>

      {SECTIONS.map((section) => (
        <section className="se-legal__section" key={section} aria-labelledby={section}>
          <h2 id={section} className="se-legal__heading">
            {t(`sprintG.privacy.sections.${section}.title`)}
          </h2>
          <p>{t(`sprintG.privacy.sections.${section}.body`)}</p>
          {section === 'contact' && (
            <p>
              <a className="se-legal__link" href={`/${language}/contact`}>
                {t('sprintG.privacy.contactLink')}
              </a>
            </p>
          )}
        </section>
      ))}

      <p className="se-legal__back">
        <a href={`/${language}/`}>{t('sprintF.common.home')}</a>
      </p>
    </section>
  );
}
