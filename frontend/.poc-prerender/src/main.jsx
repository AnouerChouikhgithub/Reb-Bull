import React from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App'
import './styles/index.css'
import { I18nProvider, resolveInitialLanguage } from './i18n/I18nProvider'
import { ThemeProvider } from './theme/ThemeProvider'
import MotionProvider from './motion/MotionProvider'

// PROTOTYPE: if the static HTML was prerendered for the same language the
// client would select, hydrate it. Otherwise (e.g. /?lang=fr on the English
// root) do a clean client render, which replaces the static markup instead of
// duplicating it, and avoids a hydration mismatch.
const rootElement = document.getElementById('root')
const app = (
  <React.StrictMode>
    <ThemeProvider>
      <I18nProvider>
        <MotionProvider>
          <App />
        </MotionProvider>
      </I18nProvider>
    </ThemeProvider>
  </React.StrictMode>
)

if (rootElement.dataset.ssrLang && rootElement.dataset.ssrLang === resolveInitialLanguage()) {
  hydrateRoot(rootElement, app)
} else {
  createRoot(rootElement).render(app)
}
