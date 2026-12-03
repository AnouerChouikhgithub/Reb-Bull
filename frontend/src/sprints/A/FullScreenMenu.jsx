import { useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { THEMES } from '../../constants/theme';
import { useI18n } from '../../i18n/I18nProvider';
import { useTheme } from '../../theme/ThemeProvider';
import {
  ChevronDownIcon,
  CloseIcon,
  MoonIcon,
  SunIcon,
  WingsMark,
} from './icons';
import useDialogFocus from './useDialogFocus';

const ENTRIES = [
  ['navChallenge', '#hero'],
  ['navDisciplines', '#disciplines'],
  ['navGallery', '#gallery'],
  ['navEvents', 'events'],
  ['navContact', 'contact'],
  ['navStories', 'search'],
];

export default function FullScreenMenu({ onClose }) {
  const { t, language, languages, setLanguage } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const panelRef = useRef(null);
  const isDark = theme === THEMES.dark;
  const themeLabel = isDark
    ? t('sprintA.header.themeToLight')
    : t('sprintA.header.themeToDark');

  const close = useCallback(() => {
    onClose();
  }, [onClose]);

  useDialogFocus(true, panelRef, close);

  return createPortal(
    <div
      id="site-menu"
      className="menu-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="site-menu-title"
      tabIndex={-1}
      ref={panelRef}
    >
      <div className="menu-overlay__inner">
        <div className="menu-overlay__top">
          <span className="menu-overlay__mark" aria-hidden="true">
            <WingsMark />
          </span>
          <p className="menu-overlay__title" id="site-menu-title">
            {t('sprintA.menu.title')}
          </p>
          <button
            type="button"
            className="menu-overlay__close"
            aria-label={t('sprintA.menu.close')}
            onClick={close}
          >
            <CloseIcon />
          </button>
        </div>

        <nav className="menu-overlay__nav" aria-label={t('sprintA.menu.navLabel')}>
          <ol className="menu-overlay__list">
            {ENTRIES.map(([key, target], index) => {
              const href = target.startsWith('#')
                ? `/${language}/${target}`
                : `/${language}/${target}`;
              return (
                <li key={target} className="menu-overlay__item">
                  <a
                    className="menu-overlay__link"
                    href={href}
                    onClick={close}
                    {...(index === 0 ? { 'data-dialog-autofocus': '' } : {})}
                  >
                    <span className="menu-overlay__index" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span>
                      {t(
                        key === 'navStories'
                          ? 'sprintF.nav.stories'
                          : `sprintA.header.${key}`,
                      )}
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="menu-overlay__foot">
          <div className="menu-overlay__tools">
            <label className="menu-lang">
              <span>{t('sprintA.header.langLabel')}</span>
              <span className="menu-lang__select-wrap">
                <select
                  className="menu-lang__select"
                  value={language}
                  onChange={(event) => setLanguage(event.target.value)}
                >
                  {languages.map((code) => (
                    <option key={code} value={code}>
                      {code.toUpperCase()}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="menu-lang__chevron" />
              </span>
            </label>

            <button
              type="button"
              className="menu-theme"
              onClick={toggleTheme}
              aria-label={themeLabel}
            >
              {isDark ? <SunIcon /> : <MoonIcon />}
              <span>{t('sprintA.menu.appearance')}</span>
            </button>
          </div>

          <p className="menu-overlay__note">{t('sprintA.menu.note')}</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
