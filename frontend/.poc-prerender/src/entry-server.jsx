// PROTOTYPE (not for production): renders the existing app tree to a string
// for a given language so build-time prerendering can emit initial HTML.
import { renderToString } from 'react-dom/server';
import App from './App';
import { I18nProvider } from './i18n/I18nProvider';
import { ThemeProvider } from './theme/ThemeProvider';
import MotionProvider from './motion/MotionProvider';

export { PAGE_META } from './i18n/I18nProvider';

export function renderApp(language) {
  return renderToString(
    <ThemeProvider>
      <I18nProvider initialLanguage={language}>
        <MotionProvider>
          <App />
        </MotionProvider>
      </I18nProvider>
    </ThemeProvider>,
  );
}
