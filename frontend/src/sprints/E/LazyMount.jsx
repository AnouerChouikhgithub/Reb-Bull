import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// Layout effect only in a real browser: the prerender and jsdom runs must not
// warn, and only the browser needs the post-mount anchor notification.
const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' && typeof IntersectionObserver !== 'undefined'
    ? useLayoutEffect
    : useEffect;

/**
 * Renders its children the first time the wrapper comes within 320 px of the
 * viewport, then keeps them mounted.
 *
 * IntersectionObserver alone leaves blank blocks when the page is jumped past a
 * section (anchor links, scroll restoration, deep links). So the wrapper also
 * mounts when it is already above the viewport on mount, on scroll, on
 * hashchange and on pageshow, and announces "lazymount" so the shell can
 * re-anchor the section the visitor asked for.
 */
export default function LazyMount({ children, minHeight = '24rem' }) {
  const hostRef = useRef(null);
  const [nearViewport, setNearViewport] = useState(
    () => typeof IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    if (nearViewport) return undefined;
    const host = hostRef.current;
    if (!host) return undefined;

    const mountedEvent = () => window.dispatchEvent(new Event('lazymount'));
    const aboveOrNear = () => {
      const rect = host.getBoundingClientRect();
      return rect.bottom > -320 && rect.top < window.innerHeight + 320;
    };

    const mount = () => {
      if (aboveOrNear()) {
        setNearViewport(true);
        return true;
      }
      return false;
    };

    if (mount()) {
      mountedEvent();
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNearViewport(true);
          observer.disconnect();
          mountedEvent();
        }
      },
      { rootMargin: '320px 0px' },
    );
    observer.observe(host);

    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (mount()) mountedEvent();
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('hashchange', onScroll);
    window.addEventListener('pageshow', onScroll);

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('hashchange', onScroll);
      window.removeEventListener('pageshow', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [nearViewport]);

  useIsomorphicLayoutEffect(() => {
    if (nearViewport) window.dispatchEvent(new Event('lazymount'));
  }, [nearViewport]);

  return (
    <div
      ref={hostRef}
      className="lazy-mount"
      style={nearViewport ? undefined : { minBlockSize: minHeight }}
    >
      {nearViewport ? children : null}
    </div>
  );
}
