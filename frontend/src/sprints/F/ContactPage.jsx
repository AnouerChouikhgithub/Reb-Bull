import { useState } from 'react';
import Contact from '../../components/Contact';
import { useI18n } from '../../i18n/I18nProvider';
import { CONTACT_CATEGORIES } from './contactContent';
import './editorial.css';

/**
 * Contact page. The form comes first (one screen), with a privacy line beside
 * the submit area; the short answers follow as secondary material.
 */
export default function ContactPage() {
  const { t, language } = useI18n();
  const [category, setCategory] = useState('');

  const groups = category
    ? CONTACT_CATEGORIES.filter((item) => item.id === category)
    : CONTACT_CATEGORIES;

  return (
    <div className="se-contact">
      <header className="se-contact__header sa-container">
        <p className="se-eyebrow">{t('sprintF.contact.eyebrow')}</p>
        <h1 className="se-contact__title">{t('sprintF.contact.title')}</h1>
        <p className="se-contact__intro">{t('sprintF.contact.intro')}</p>
      </header>

      <section className="se-contact__form sa-container" aria-labelledby="se-contact-form-title">
        <h2 id="se-contact-form-title" className="se-contact__section-title">
          {t('sprintF.contact.formTitle')}
        </h2>
        <Contact category={category} onCategoryChange={setCategory} />
        <p className="se-contact__privacy">
          {t('sprintG.contact.privacyNote')}{' '}
          <a href={`/${language}/privacy`}>{t('sprintG.contact.privacyLink')}</a>
        </p>
      </section>

      <section className="se-contact__faq sa-container" aria-labelledby="se-contact-faq-title">
        <h2 id="se-contact-faq-title" className="se-contact__section-title">
          {t('sprintF.contact.faqTitle')}
        </h2>
        <p className="se-contact__section-intro">{t('sprintF.contact.faqIntro')}</p>

        <div className="se-contact__choices" role="group" aria-label={t('sprintF.contact.chooserLabel')}>
          {CONTACT_CATEGORIES.map((item) => {
            const active = category === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className="se-contact__choice"
                aria-pressed={active}
                onClick={() => setCategory(active ? '' : item.id)}
              >
                <span className="se-contact__choice-label">
                  {t(`sprintF.contact.categories.${item.id}.label`)}
                </span>
                <span className="se-contact__choice-desc">
                  {t(`sprintF.contact.categories.${item.id}.description`)}
                </span>
              </button>
            );
          })}
        </div>

        {category && (
          <button type="button" className="se-contact__clear" onClick={() => setCategory('')}>
            {t('sprintF.contact.clearChoice')}
          </button>
        )}

        {groups.map((group) => (
          <div className="se-faq__group" key={group.id}>
            <h3 className="se-faq__group-title">
              {t(`sprintF.contact.categories.${group.id}.label`)}
            </h3>
            <div className="se-faq__list">
              {group.faq.map((faqId) => (
                <details className="se-faq__item" key={faqId}>
                  <summary className="se-faq__q">
                    {t(`sprintF.contact.faq.${group.id}.${faqId}.q`)}
                  </summary>
                  <p className="se-faq__a">
                    {t(`sprintF.contact.faq.${group.id}.${faqId}.a`)}
                  </p>
                </details>
              ))}
            </div>
          </div>
        ))}

        <aside className="se-contact__notice">
          <p className="se-contact__notice-label">{t('sprintF.contact.unofficialLabel')}</p>
          <p className="se-contact__notice-body">{t('sprintF.contact.unofficialBody')}</p>
        </aside>
      </section>
    </div>
  );
}
