import { describe, expect, it } from 'vitest';
import {
  LANGUAGE_PATHS,
  PAGE_META,
  SUPPORTED_LANGUAGES,
  buildLanguageUrl,
  languageFromPathname,
  languageFromSearch,
  resolveRouteLanguage,
} from './languageRoutes';

describe('language routes', () => {
  it('recognizes only complete language path segments', () => {
    expect(languageFromPathname('/fr/')).toBe('fr');
    expect(languageFromPathname('/ar/projects')).toBe('ar');
    expect(languageFromPathname('/english/')).toBeNull();
    expect(languageFromPathname('/en')).toBe('en');
  });

  it('accepts supported legacy query values only', () => {
    expect(languageFromSearch('?lang=ar')).toBe('ar');
    expect(languageFromSearch('?lang=de')).toBeNull();
    expect(languageFromSearch('')).toBeNull();
  });

  it('builds a canonical URL while preserving unrelated query and hash', () => {
    expect(buildLanguageUrl('fr', { search: '?lang=en&ref=mail', hash: '#projects' }))
      .toBe('/fr/?ref=mail#projects');
  });

  it('keeps the current page, query and hash when the language changes', () => {
    expect(buildLanguageUrl('ar', {
      pathname: '/fr/events/thermal-cup/rules',
      search: '?ref=mail',
      hash: '#rules',
    })).toBe('/ar/events/thermal-cup/rules?ref=mail#rules');
    expect(buildLanguageUrl('fr', { pathname: '/ar/story/the-quiet-line' }))
      .toBe('/fr/story/the-quiet-line');
    expect(buildLanguageUrl('en', { pathname: '/', hash: '#gallery' })).toBe('/en/#gallery');
    expect(buildLanguageUrl('ar', { pathname: '/en' })).toBe('/ar/');
  });

  it('treats an inner page in any language as its own canonical URL', () => {
    expect(resolveRouteLanguage({
      pathname: '/ar/events/thermal-cup/rules',
      search: '?ref=mail',
      hash: '#rules',
    })).toEqual({ language: 'ar', redirect: null });
  });

  it('redirects a legacy query language to its path', () => {
    expect(resolveRouteLanguage({
      pathname: '/',
      search: '?lang=ar&ref=mail',
      hash: '#contact',
    })).toEqual({
      language: 'ar',
      redirect: '/ar/?ref=mail#contact',
    });
  });

  it('uses stored or browser language on the root path', () => {
    expect(resolveRouteLanguage({ pathname: '/', storedLanguage: 'fr' })).toEqual({
      language: 'fr',
      redirect: '/fr/',
    });
    expect(resolveRouteLanguage({ pathname: '/', browserLanguage: 'ar' })).toEqual({
      language: 'ar',
      redirect: '/ar/',
    });
    expect(resolveRouteLanguage({ pathname: '/', storedLanguage: 'de' })).toEqual({
      language: 'en',
      redirect: null,
    });
  });

  it('keeps language paths canonical and treats unknown paths as English', () => {
    expect(resolveRouteLanguage({ pathname: '/fr/' })).toEqual({ language: 'fr', redirect: null });
    expect(resolveRouteLanguage({ pathname: '/unknown' })).toEqual({ language: 'en', redirect: null });
  });

  it('has a complete localized metadata record for every route', () => {
    for (const language of SUPPORTED_LANGUAGES) {
      expect(LANGUAGE_PATHS[language]).toMatch(new RegExp(`^/${language}/$`));
      expect(PAGE_META[language].title.length).toBeGreaterThan(10);
      expect(PAGE_META[language].description.length).toBeGreaterThan(10);
      expect(PAGE_META[language].imageAlt.length).toBeGreaterThan(10);
    }

  });
});
