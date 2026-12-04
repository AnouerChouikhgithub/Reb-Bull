/**
 * All localStorage keys in one place. Never scatter string literals —
 * the inline FOUC script in index.html reads the same theme key.
 */
export const STORAGE_KEYS = {
  theme: 'prendstesailes-theme',
  language: 'prendstesailes-language',
}

/** Theme values (dark is the default; index.html FOUC script matches). */
export const THEMES = {
  dark: 'dark',
  light: 'light',
}

export const DEFAULT_THEME = THEMES.dark
