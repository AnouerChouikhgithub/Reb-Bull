import { useEffect } from 'react';
import AppShell from './AppShell';
import { useRoute } from './lib/router';

export default function App() {
  const route = useRoute();

  useEffect(() => {
    if (route.name === 'home' && !window.location.hash) return;
    if (window.location.hash) return;
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previous;
  }, [route]);

  return <AppShell route={route} />;
}
