import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import en from './en.json';
import fr from './fr.json';
import ar from './ar.json';
import { readStorage, writeStorage } from '../utils/storage';
import { LANGUAGE_STORAGE_KEY, DEFAULT_LANGUAGE, RTL_LANGUAGES } from '../constants/i18nConfig';

const dictionaries = { en, fr, ar };
const supportedLanguages = Object.keys(dictionaries);

// PROTOTYPE: single source for per-language document metadata. Used by the
// client effect below AND by the build-time prerender script.
export const PAGE_META = {
  en: {
    title: 'Anouer — Engineering & Innovation Portfolio',
    description: 'Anouer Chouikh — Engineering & Innovation Portfolio',
  },
  fr: {
    title: 'Anouer — Portfolio d\'ingénierie et d\'innovation',
    description: 'Anouer Chouikh — Portfolio d\'ingénierie et d\'innovation',
  },
  ar: {
    title: 'أنور شويخ — معرض هندسة وابتكار',
    description: 'أنور شويخ — معرض هندسة وابتكار',
  },
};

const getInitialLanguage = () => {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE;
  try {
    // PROTOTYPE: /en/, /fr/, /ar/ path prefix (prerendered language variants).
    const pathLanguage = window.location.pathname.match(/^\/(en|fr|ar)(\/|$)/)?.[1];
    if (supportedLanguages.includes(pathLanguage)) return pathLanguage;
    const queryLanguage = new URLSearchParams(window.location.search).get('lang');
    if (supportedLanguages.includes(queryLanguage)) return queryLanguage;
    const storedLanguage = readStorage(LANGUAGE_STORAGE_KEY);
    if (supportedLanguages.includes(storedLanguage)) return storedLanguage;
    const browserLang = window.navigator.language?.slice(0, 2);
    if (supportedLanguages.includes(browserLang)) return browserLang;
  } catch {
    // Ignore storage/navigator access errors
  }
  return DEFAULT_LANGUAGE;
};

// PROTOTYPE: exported so main.jsx can decide between hydrating prerendered
// markup and a clean client render, without duplicating the rules.
export const resolveInitialLanguage = getInitialLanguage;

const getValue = (dictionary, key) => key.split('.').reduce((value, part) => value?.[part], dictionary);

const I18nContext = createContext(null);

export function I18nProvider({ children, initialLanguage }) {
  const [language, setLanguage] = useState(() => initialLanguage ?? getInitialLanguage());
  const dictionary = dictionaries[language] || dictionaries.en;
  const isRtl = RTL_LANGUAGES.has(language);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    const meta = PAGE_META[language] || PAGE_META.en;
    document.title = meta.title;

    document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description);

    // Dynamic Arabic font stylesheet loading
    if (isRtl) {
      if (!document.getElementById('arabic-font')) {
        const link = document.createElement('link');
        link.id = 'arabic-font';
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap';
        document.head.appendChild(link);
      }
    }

    window.dispatchEvent(new Event('localechange'));
    writeStorage(LANGUAGE_STORAGE_KEY, language);
  }, [language, isRtl]);

  const value = useMemo(() => ({
    language,
    languages: supportedLanguages,
    isRtl,
    setLanguage,
    t: (key, fallback = key) => getValue(dictionary, key) ?? getValue(en, key) ?? fallback,
  }), [dictionary, language, isRtl]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside I18nProvider');
  return context;
}
