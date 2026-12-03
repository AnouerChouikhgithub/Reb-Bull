/**
 * All localStorage keys in one place. Never scatter string literals —
 * the inline FOUC script in index.html reads the same theme key.
 * The legacy portfolio keys are only read once and then replaced.
 */
export const STORAGE_KEYS = {
  theme: 'prendstesailes-theme',
  language: 'prendstesailes-language',
}

/** Keys from the portfolio-era build, migrated on first read. */
export const LEGACY_STORAGE_KEYS = {
  theme: 'portfolio-theme',
  language: 'portfolio-language',
}

/** Theme values (dark is the default; index.html FOUC script matches). */
export const THEMES = {
  dark: 'dark',
  light: 'light',
}

export const DEFAULT_THEME = THEMES.dark
