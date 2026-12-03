import { Children, useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';

function railStep(track) {
  const cards = track.querySelectorAll('.rail__item');
  const first = cards[0];
  const second = cards[1];
  if (!first) return 0;
  if (second) {
    const distance = Math.abs(second.offsetLeft - first.offsetLeft);
    if (distance > 0) return distance;
  }
  return first.offsetWidth + 24;
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Horizontal card rail.
 *
 * - Native overflow scrolling with CSS scroll-snap (no JS carousel).
 * - Prev/next move one view; both are 44 px targets and disable at the edges.
 * - A polite "x of y" status follows the scroll position.
 * - "View all" is either a link (viewAllHref) or a disclosure that turns the
 *   track into a wrapped grid — useful when the site has no second page yet.
 *
 * The step is measured from the rendered cards, not hard-coded, so the 3-up /
 * 2-up / 1-up-with-peek breakpoints stay in CSS only.
 */
export default function Rail({
  id,
  eyebrow,
  title,
  viewAllHref,
  viewAllLabel,
  children,
}) {
  const { t } = useI18n();
  const trackRef = useRef(null);
  const frameRef = useRef(0);
  const [expanded, setExpanded] = useState(false);
  const [position, setPosition] = useState({ start: 1, total: 0, atStart: true, atEnd: true });

  const items = Children.toArray(children).filter(Boolean);
  const trackId = `${id}-track`;
  const titleId = `${id}-title`;
  const viewAllText = viewAllLabel ?? t('rail.viewAll');
  const statusText = `${position.start} ${t('rail.of')} ${position.total}`;

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const total = track.querySelectorAll('.rail__item').length;
    if (!total) return;
    const step = Math.max(railStep(track), 1);
    const scroll = Math.abs(track.scrollLeft);
    const start = Math.min(total, Math.floor(scroll / step + 0.5) + 1);
    const atStart = scroll <= 2;
    const atEnd = scroll + track.clientWidth >= track.scrollWidth - 2;
    setPosition((previous) =>
      previous.start === start &&
      previous.total === total &&
      previous.atStart === atStart &&
      previous.atEnd === atEnd
        ? previous
        : { start, total, atStart, atEnd },
    );
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    const onScroll = () => {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = requestAnimationFrame(measure);
    };

    measure();
    track.addEventListener('scroll', onScroll, { passive: true });
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onScroll);
    observer?.observe(track);

    return () => {
      track.removeEventListener('scroll', onScroll);
      observer?.disconnect();
      cancelAnimationFrame(frameRef.current);
    };
  }, [measure, expanded]);

  const scrollByView = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    const step = Math.max(railStep(track), 1);
    const perView = Math.max(1, Math.round(track.clientWidth / step));
    const isRtl = getComputedStyle(track).direction === 'rtl';
    track.scrollBy({
      left: step * perView * (isRtl ? -direction : direction),
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  return (
    <section id={id} className="rail" aria-labelledby={titleId}>
      <div className="rail__inner">
        <header className="rail__head">
          <div className="rail__heading">
            {eyebrow && <p className="rail__eyebrow">{eyebrow}</p>}
            <h2 id={titleId} className="rail__title">{title}</h2>
          </div>

          <div className="rail__tools">
            {!expanded && position.total > 0 && (
              <p className="rail__status" aria-live="polite" aria-atomic="true">
                {statusText}
              </p>
            )}

            <button
              type="button"
              className="rail__button"
              onClick={() => scrollByView(-1)}
              disabled={expanded || position.atStart}
              aria-label={t('rail.previous')}
              aria-controls={trackId}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>

            <button
              type="button"
              className="rail__button"
              onClick={() => scrollByView(1)}
              disabled={expanded || position.atEnd}
              aria-label={t('rail.next')}
              aria-controls={trackId}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>

            {viewAllHref ? (
              <a className="rail__view-all" href={viewAllHref}>{viewAllText}</a>
            ) : (
              <button
                type="button"
                className="rail__view-all"
                aria-expanded={expanded}
                aria-controls={trackId}
                onClick={() => setExpanded((value) => !value)}
              >
                {expanded ? t('rail.showLess') : viewAllText}
              </button>
            )}
          </div>
        </header>

        <ul
          id={trackId}
          ref={trackRef}
          className="rail__track"
          tabIndex={0}
          aria-labelledby={titleId}
          data-expanded={expanded ? 'true' : 'false'}
        >
          {items.map((item, index) => (
            <li key={item.key ?? index} className="rail__item">{item}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
