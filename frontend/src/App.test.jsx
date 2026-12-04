// Scroll behaviour of the real App, on the same path the browser uses.
//
// A language switch is a URL change that keeps the page; it must not move the
// reader. A real navigation still starts at the top, and an anchor still lands.
import { act, render } from '@testing-library/react';
import { useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import App from './App';
import { I18nProvider, useI18n } from './i18n/I18nProvider';
import { ThemeProvider } from './theme/ThemeProvider';
import { navigate } from './lib/router';

let i18n;

function Probe() {
  const value = useI18n();
  useEffect(() => {
    i18n = value;
  }, [value]);
  return null;
}

function renderApp() {
  return render(
    <ThemeProvider>
      <I18nProvider initialLanguage="en">
        <Probe />
        <App />
      </I18nProvider>
    </ThemeProvider>,
  );
}

describe('App scroll behaviour', () => {
  it('keeps the reader in place when the language changes on an inner page', () => {
    window.history.replaceState({}, '', '/en/events');
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    renderApp();

    // The page was opened at its top; the reader has moved down since.
    scrollTo.mockClear();
    window.scrollY = 620;

    act(() => i18n.setLanguage('fr'));

    expect(window.location.pathname).toBe('/fr/events');
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('starts a real navigation at the top of the new page', () => {
    window.history.replaceState({}, '', '/en/events');
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    renderApp();
    scrollTo.mockClear();

    act(() => navigate('/fr/events/thermal-cup'));

    expect(window.location.pathname).toBe('/fr/events/thermal-cup');
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('still lands on the section an anchor link names', () => {
    window.history.replaceState({}, '', '/en/events#hero');
    const hero = document.createElement('div');
    hero.id = 'hero';
    document.body.appendChild(hero);
    const scrollIntoView = vi.fn();
    hero.scrollIntoView = scrollIntoView;
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    renderApp();

    expect(scrollIntoView).toHaveBeenCalled();
  });
});
