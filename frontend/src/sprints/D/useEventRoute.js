// Event routes are parsed by src/lib/router.js (one route model for the whole
// site). This module only keeps the tab list in one place for the event page.
export const EVENT_TABS = ['info', 'rules', 'faq'];

export function eventTabFrom(pathname) {
  const match = /\/(info|rules|faq)\/?$/.exec(String(pathname ?? ''));
  return match ? match[1] : 'info';
}
