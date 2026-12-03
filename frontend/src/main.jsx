import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/index.css';
import { I18nProvider, resolveBrowserLanguage } from './i18n/I18nProvider';
import { ThemeProvider } from './theme/ThemeProvider';
import { initRouter } from './lib/router';

const rootElement = document.getElementById('root')
const route = resolveBrowserLanguage()

if (route.redirect) {
  window.location.replace(route.redirect)
} else {
  initRouter()

  const app = (
    <React.StrictMode>
      <ThemeProvider>
        <I18nProvider>
          <App />
        </I18nProvider>
      </ThemeProvider>
    </React.StrictMode>
  )

  createRoot(rootElement).render(app)
}
