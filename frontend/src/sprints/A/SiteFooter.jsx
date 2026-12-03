import { useI18n } from '../../i18n/I18nProvider';
import { ATHLETES, STORIES } from '../../data/editorial';
import { ChevronDownIcon, WingsMark } from './icons';

const PRIMARY_LINKS = [
  ['navChallenge', '#hero'],
  ['navDisciplines', '#disciplines'],
  ['navGallery', '#gallery'],
  ['navEvents', 'events'],
  ['navContact', 'contact'],
];

export default function SiteFooter() {
  const { t, language, languages, setLanguage } = useI18n();
  const path = (target) => `/${language}/${target}`;

  return (
    <footer id="mentions" className="sa-footer">
      <div className="sa-container sa-footer__inner">
        <div className="sa-footer__identity">
          <span className="sa-footer__mark" aria-hidden="true">
            <WingsMark />
          </span>
          <div>
            <p className="sa-footer__name">{t('sprintA.header.brand')}</p>
            <p className="sa-footer__made">{t('sprintA.footer.madeBy')}</p>
          </div>
        </div>

        <div className="sa-footer__notice">
          <h2 className="sa-footer__title">{t('sprintA.footer.noticeTitle')}</h2>
          <p className="sa-footer__disclaimer">{t('sprintA.footer.disclaimer')}</p>
          <p className="sa-footer__text">{t('sprintA.footer.notice')}</p>
        </div>

        <nav className="sa-footer__nav" aria-label={t('sprintA.footer.navLabel')}>
          {PRIMARY_LINKS.map(([key, target]) => (
            <a key={target} href={path(target)}>{t(`sprintA.header.${key}`)}</a>
          ))}
          <a href={path(`story/${STORIES[0].slug}`)}>{t('sprintF.nav.stories')}</a>
          <a href={path(`athlete/${ATHLETES[0].slug}`)}>{t('sprintF.nav.athletes')}</a>
          <a href={path('search')}>{t('sprintF.nav.search')}</a>
        </nav>

        <nav className="sa-footer__legal" aria-label={t('sprintG.privacy.legalLabel')}>
          <a href={path('privacy')}>{t('sprintG.privacy.footerPrivacy')}</a>
          <a href={`${path('privacy')}#cookies`}>{t('sprintG.privacy.footerCookies')}</a>
          <a href={`${path('privacy')}#credit`}>{t('sprintG.privacy.footerCredit')}</a>
        </nav>

        <label className="sa-footer__lang">
          <span className="sa-footer__lang-label">
            {t('sprintA.footer.languageLabel')}
          </span>
          <span className="sa-footer__lang-wrap">
            <select
              className="sa-footer__select"
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
            >
              {languages.map((code) => (
                <option key={code} value={code}>
                  {code.toUpperCase()}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="sa-footer__chevron" />
          </span>
        </label>

        <div className="sa-footer__meta">
          <p>{t('sprintA.footer.year')}</p>
          <p>{t('sprintF.common.fictional')}</p>
          <a className="sa-footer__top" href="#main">
            {t('sprintA.footer.backToTop')}
          </a>
        </div>
      </div>
    </footer>
  );
}
