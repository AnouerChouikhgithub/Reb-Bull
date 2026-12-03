/**
 * i18n configuration: detection order, RTL rules.
 * Keep in sync with src/i18n/ dictionary files.
 */
export const DEFAULT_LANGUAGE = 'en'

/** Languages rendered right-to-left. */
export const RTL_LANGUAGES = new Set(['ar'])

/** localStorage key used by I18nProvider (legacy key is migrated). */
export const LANGUAGE_STORAGE_KEY = 'prendstesailes-language'
export const LEGACY_LANGUAGE_STORAGE_KEY = 'portfolio-language'
