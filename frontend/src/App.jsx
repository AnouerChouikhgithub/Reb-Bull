import AppShell from './AppShell';
import { useRoute } from './lib/router';

export default function App() {
  const route = useRoute();

  // Scrolling belongs to AppShell: it starts a new page at the top, lands on
  // an anchor, and keeps the reader's place when only the language changes.
  // A second effect here scrolled to the top on every route change, including
  // a language switch on an inner page.
  return <AppShell route={route} />;
}
