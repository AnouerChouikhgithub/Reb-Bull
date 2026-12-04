import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider, useI18n } from './I18nProvider';
import { useRoute } from '../lib/router';
import { LANGUAGE_STORAGE_KEY } from '../constants/i18nConfig';

function RouteProbe() {
  const route = useRoute();
  const { language, isRtl, setLanguage } = useI18n();
  return (
    <div>
      <span data-testid="route">{`${route.language}|${route.name}|${route.tab ?? ''}`}</span>
      <span data-testid="ui">{`${language}|${isRtl ? 'rtl' : 'ltr'}`}</span>
      <button type="button" onClick={() => setLanguage('ar')}>ar</button>
    </div>
  );
}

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

  it('keeps the current page, query and hash when the language changes', () => {
    window.history.replaceState({}, '', '/fr/events/thermal-cup/rules?ref=mail#rules');
    render(
      <I18nProvider initialLanguage="fr">
        <RouteProbe />
      </I18nProvider>,
    );

    expect(screen.getByTestId('route')).toHaveTextContent('fr|event|rules');
    fireEvent.click(screen.getByRole('button', { name: 'ar' }));

    expect(window.location.pathname).toBe('/ar/events/thermal-cup/rules');
    expect(window.location.search).toBe('?ref=mail');
    expect(window.location.hash).toBe('#rules');
    expect(screen.getByTestId('route')).toHaveTextContent('ar|event|rules');
    expect(screen.getByTestId('ui')).toHaveTextContent('ar|rtl');
  });

  it('follows back and forward to the language named in the URL', () => {
    window.history.replaceState({}, '', '/fr/story/the-quiet-line');
    const { result } = renderHook(() => useI18n(), {
      wrapper: ({ children }) => <I18nProvider initialLanguage="fr">{children}</I18nProvider>,
    });
    expect(result.current.language).toBe('fr');

    act(() => {
      window.history.back();
    });
    expect(result.current.language).toBe('fr');

    act(() => {
      window.history.replaceState({}, '', '/ar/story/the-quiet-line');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(result.current.language).toBe('ar');

    act(() => {
      window.history.replaceState({}, '', '/fr/story/the-quiet-line');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(result.current.language).toBe('fr');
  });

  it('ignores unsupported languages', () => {
    window.history.replaceState({}, '', '/en/');
    const { result } = renderHook(() => useI18n(), { wrapper });

    act(() => result.current.setLanguage('de'));

    expect(result.current.language).toBe('en');
    expect(window.location.pathname).toBe('/en/');
  });
});
