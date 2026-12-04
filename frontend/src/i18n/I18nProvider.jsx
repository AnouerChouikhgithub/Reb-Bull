import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from './en.json';
import fr from './fr.json';
import ar from './ar.json';
import { readStorage, writeStorage } from '../utils/storage';
import {
  LANGUAGE_STORAGE_KEY,
  DEFAULT_LANGUAGE,
  RTL_LANGUAGES,
} from '../constants/i18nConfig';
import {
  SUPPORTED_LANGUAGES,
  buildLanguageUrl,
  isSupportedLanguage,
  languageFromPathname,
  languageFromSearch,
  resolveRouteLanguage,
} from './languageRoutes';
import { navigate } from '../lib/router';

const dictionaries = { en, fr, ar };

// Sprint translation parts: one file per sprint per language in src/i18n/parts/.
const partModules = import.meta.glob('./parts/*.json', { eager: true });

function mergeParts(language) {
  const merged = {};
  for (const [path, module] of Object.entries(partModules)) {
    const match = path.match(/\/parts\/([^.]+)\.([a-z]{2})\.json$/);
    if (!match) continue;
    const [, , lang] = match;
    if (lang !== language) continue;
    const data = module?.default ?? module ?? {};
    Object.assign(merged, data);
  }
  return merged;
}

/**
 * Language for the current browser location, plus the canonical URL to
 * replace it with when the current URL is not canonical (legacy ?lang=,
 * or the root URL for a non-English visitor). Browser-only.
 */
export function resolveBrowserLanguage() {
  const { pathname, search, hash } = window.location;
  let browserLanguage = null;
  try {
    browserLanguage = window.navigator.language?.slice(0, 2) ?? null;
  } catch {
    // navigator access can be denied; fall back to English
  }
  return resolveRouteLanguage({
    pathname,
    search,
    hash,
    storedLanguage:
      readStorage(LANGUAGE_STORAGE_KEY),
    browserLanguage,
  });
}

const getValue = (dictionary, key) => key.split('.').reduce((value, part) => value?.[part], dictionary);

/**
 * Keeps the document language and direction in step with the interface.
 * Titles, descriptions, canonicals and social tags belong to the route and
 * are applied by src/lib/meta.js, so they can never disagree with the page.
 */
function applyDocumentLanguage(language, isRtl) {
  document.documentElement.lang = language;
  document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
}

const I18nContext = createContext(null);

export function I18nProvider({ children, initialLanguage }) {
  // The server render passes its language explicitly. In the browser the
  // language comes from the URL, so the markup can hydrate.
  const [language, setLanguageState] = useState(
    () => initialLanguage ?? resolveBrowserLanguage().language,
  );
  const dictionary = useMemo(
    () => ({ ...(dictionaries[language] || dictionaries.en), ...mergeParts(language) }),
    [language],
  );
  const isRtl = RTL_LANGUAGES.has(language);

  // A language switch is a real URL change (no page reload). The URL and the
  // displayed language stay in step, and the back/forward buttons work.
  const setLanguage = useCallback((nextLanguage) => {
    if (!isSupportedLanguage(nextLanguage)) return;
    const { pathname, search, hash } = window.location;
    const target = buildLanguageUrl(nextLanguage, { pathname, search, hash });
    // navigate() pushes the URL and tells the route hook to re-read the path,
    // so the header links, the canonical URL and the event tabs follow the
    // address bar. The route name does not change, so the page stays mounted.
    if (target !== pathname + search + hash) navigate(target);
    setLanguageState(nextLanguage);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const { pathname, search } = window.location;
      setLanguageState(
        languageFromPathname(pathname) ?? languageFromSearch(search) ?? DEFAULT_LANGUAGE,
      );
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    applyDocumentLanguage(language, isRtl);
    window.dispatchEvent(new Event('localechange'));
    writeStorage(LANGUAGE_STORAGE_KEY, language);
  }, [language, isRtl]);

  const value = useMemo(() => ({
    language,
    languages: SUPPORTED_LANGUAGES,
    isRtl,
    setLanguage,
    t: (key, fallback = key) => getValue(dictionary, key) ?? getValue(en, key) ?? fallback,
  }), [dictionary, language, isRtl, setLanguage]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside I18nProvider');
  return context;
}
