import { useEffect, useState } from 'react';
import { THEMES } from '../../constants/theme';
import { useI18n } from '../../i18n/I18nProvider';
import { useTheme } from '../../theme/ThemeProvider';
import FullScreenMenu from './FullScreenMenu';
import SearchDialog from './SearchDialog';
import {
  ChevronDownIcon,
  MoonIcon,
  SearchIcon,
  SunIcon,
  WingsMark,
} from './icons';

/** Nav links are real URLs: anchors on the home page, pages elsewhere. */
const NAV_ITEMS = [
  ['navChallenge', '#hero'],
  ['navDisciplines', '#disciplines'],
  ['navGallery', '#gallery'],
  ['navEvents', 'events'],
  ['navContact', 'contact'],
];

export default function SiteHeader() {
  const { t, language, languages, setLanguage } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const isDark = theme === THEMES.dark;
  const themeLabel = isDark
    ? t('sprintA.header.themeToLight')
    : t('sprintA.header.themeToDark');

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 8);
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const openSearch = () => {
    setMenuOpen(false);
    setSearchOpen(true);
  };

  const openMenu = () => {
    setSearchOpen(false);
    setMenuOpen(true);
  };

  return (
    <>
      <header className="site-header" data-state={scrolled ? 'solid' : 'over-hero'}>
        <div className="sa-container site-header__inner">
          <a
            className="site-brand"
            href={`/${language}/`}
            aria-label={t('sprintA.header.brandHome')}
          >
            <span className="site-brand__mark" aria-hidden="true">
              <WingsMark />
            </span>
            <span className="site-brand__name">{t('sprintA.header.brand')}</span>
          </a>

          <nav className="site-nav" aria-label={t('sprintA.header.navLabel')}>
            {NAV_ITEMS.map(([key, target]) => (
              <a key={target} className="site-nav__link" href={`/${language}/${target}`}>
                {t(`sprintA.header.${key}`)}
              </a>
            ))}
          </nav>

          <div className="site-header__actions">
            <button
              type="button"
              className="site-control"
              aria-label={t('sprintA.header.searchOpen')}
              aria-haspopup="dialog"
              aria-expanded={searchOpen}
              onClick={openSearch}
            >
              <SearchIcon />
            </button>

            <label className="site-lang">
              <span className="sa-visually-hidden">{t('sprintA.header.langLabel')}</span>
              <select
                className="site-lang__select"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
              >
                {languages.map((code) => (
                  <option key={code} value={code}>
                    {code.toUpperCase()}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="site-lang__chevron" />
            </label>

            <button
              type="button"
              className="site-control site-control--theme"
              onClick={toggleTheme}
              aria-label={themeLabel}
              title={themeLabel}
            >
              {isDark ? <SunIcon /> : <MoonIcon />}
            </button>

            <button
              type="button"
              className="site-control site-burger"
              aria-label={t('sprintA.header.menuOpen')}
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              onClick={openMenu}
            >
              <span className="site-burger__line" aria-hidden="true" />
              <span className="site-burger__line" aria-hidden="true" />
              <span className="site-burger__line" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && <FullScreenMenu onClose={() => setMenuOpen(false)} />}
      {searchOpen && <SearchDialog onClose={() => setSearchOpen(false)} />}
    </>
  );
}
