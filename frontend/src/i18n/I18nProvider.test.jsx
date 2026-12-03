import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider, useI18n } from './I18nProvider';
import { LANGUAGE_STORAGE_KEY } from '../constants/i18nConfig';

const wrapper = ({ children }) => (
  <I18nProvider initialLanguage="en">{children}</I18nProvider>
);

describe('I18nProvider', () => {
  it('switches to Arabic, updates the URL and applies RTL direction', () => {
    window.history.replaceState({}, '', '/en/');

    const { result } = renderHook(() => useI18n(), { wrapper });
    expect(result.current.language).toBe('en');
    expect(document.documentElement.lang).toBe('en');

    act(() => result.current.setLanguage('ar'));

    expect(result.current.language).toBe('ar');
    expect(result.current.isRtl).toBe(true);
    expect(window.location.pathname).toBe('/ar/');
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
    // Page titles, canonicals and social tags belong to the route, not to
    // the language switch; src/lib/meta.js owns them.
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ar');
  });

  it('ignores unsupported languages', () => {
    window.history.replaceState({}, '', '/en/');
    const { result } = renderHook(() => useI18n(), { wrapper });

    act(() => result.current.setLanguage('de'));

    expect(result.current.language).toBe('en');
    expect(window.location.pathname).toBe('/en/');
  });
});
