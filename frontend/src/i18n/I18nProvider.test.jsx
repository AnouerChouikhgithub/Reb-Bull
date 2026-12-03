import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider, useI18n } from './I18nProvider';
import { LANGUAGE_STORAGE_KEY } from '../constants/i18nConfig';
import { PAGE_META } from './languageRoutes';

const wrapper = ({ children }) => (
  <I18nProvider initialLanguage="en">{children}</I18nProvider>
);

describe('I18nProvider', () => {
  it('switches to Arabic, updates the URL and applies RTL metadata', () => {
    window.history.replaceState({}, '', '/en/');
    document.head.insertAdjacentHTML(
      'beforeend',
      '<meta name="description" content="old" /><link rel="canonical" href="/" />',
    );

    const { result } = renderHook(() => useI18n(), { wrapper });
    expect(result.current.language).toBe('en');
    expect(document.documentElement.lang).toBe('en');

    act(() => result.current.setLanguage('ar'));

    expect(result.current.language).toBe('ar');
    expect(result.current.isRtl).toBe(true);
    expect(window.location.pathname).toBe('/ar/');
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.title).toBe(PAGE_META.ar.title);
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      PAGE_META.ar.description,
    );
    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://anouer-chouikh.netlify.app/ar/',
    );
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
