import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../i18n/I18nProvider';
import MixedText from './MixedText';
import useModalAccessibility from '../hooks/useModalAccessibility';
import CinematicGallery from './gallery/CinematicGallery';
import ModalErrorBoundary from './ModalErrorBoundary';
import { scrollToId } from '../motion/lenisStore';
import {
  ALL_EVENTS,
  EVENT_HYPERLINK_DEFINITIONS,
  ORDERED_PARTICIPATED_EVENTS,
  ORGANIZED_EVENTS,
} from '../data/events';


const renderProjectLinksInText = (text, onClose, isRtl = false) => {
  if (!text) {
    return text;
  }

  const hyperlinkDefinitions = EVENT_HYPERLINK_DEFINITIONS;

  const textLower = text.toLowerCase();
  const parts = [];
  let cursor = 0;

  while (cursor < text.length) {
    let bestMatch = null;
    let bestMatchScore = Number.NEGATIVE_INFINITY;

    for (const definition of hyperlinkDefinitions) {
      const targetLabel = definition.label.toLowerCase();
      const matchIndex = textLower.indexOf(targetLabel, cursor);

      if (matchIndex === -1) {
        continue;
      }

      const beforeChar = matchIndex > 0 ? text[matchIndex - 1] : ' ';
      const afterChar = matchIndex + definition.label.length < text.length ? text[matchIndex + definition.label.length] : ' ';
      const isStandaloneMatch = !/[A-Za-z0-9]/.test(beforeChar) && !/[A-Za-z0-9]/.test(afterChar);

      if (!isStandaloneMatch) {
        continue;
      }

      const matchedText = text.slice(matchIndex, matchIndex + definition.label.length);
      const isSpecificGroupOrChapter = /(chapter|group)/i.test(definition.label);
      const score = (isSpecificGroupOrChapter ? 1000 : 0) + definition.label.length;

      const shouldReplaceMatch =
        !bestMatch ||
        matchIndex < bestMatch.matchIndex ||
        (matchIndex === bestMatch.matchIndex && score > bestMatchScore) ||
        (matchIndex === bestMatch.matchIndex && score === bestMatchScore && definition.label.length > bestMatch.label.length);

      if (shouldReplaceMatch) {
        bestMatch = {
          matchIndex,
          matchedText,
          ...definition,
        };
        bestMatchScore = score;
      }
    }

    if (!bestMatch) {
      parts.push(<MixedText key={`chunk-${cursor}`} text={text.slice(cursor)} isRtl={isRtl} />);
      break;
    }

    if (bestMatch.matchIndex > cursor) {
      parts.push(
        <MixedText
          key={`chunk-${cursor}`}
          text={text.slice(cursor, bestMatch.matchIndex)}
          isRtl={isRtl}
        />
      );
    }

    parts.push(
      <a
        key={`${bestMatch.label}-${bestMatch.matchIndex}`}
        href={bestMatch.href}
        onClick={(event) => {
          event.preventDefault();
          onClose();

          if (bestMatch.href.startsWith('#community-')) {
            const [hashPath, queryString = ''] = bestMatch.href.split('?');
            const slug = hashPath.replace('#community-', '');
            const chapterQuery = new URLSearchParams(queryString).get('chapter');

            // Community listens for this event (works even when the hash is
            // already on the same community, where no hashchange fires).
            window.dispatchEvent(new CustomEvent('open-community', { detail: { slug, chapter: chapterQuery || null } }));
            window.location.hash = bestMatch.href;
            return;
          }

          window.location.hash = bestMatch.href;
        }}
        className={bestMatch.className}
        aria-label={`${bestMatch.matchedText}`}
        title={bestMatch.matchedText}
      >
        <MixedText text={bestMatch.matchedText} isRtl={isRtl} />
      </a>
    );

    cursor = bestMatch.matchIndex + bestMatch.matchedText.length;
  }

  return parts;
};

/** Director's-cut HUD: REC dot, per-slide timecode, frame counter, crop marks. */
function EventHud({ index, count }) {
  const seconds = (index + 1) * 1.5;
  const timecode = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}:${String(Math.floor((seconds % 1) * 24)).padStart(2, '0')}`;
  return (
    <>
      <span className="cine-cropmark cine-cropmark--tl" aria-hidden="true" />
      <span className="cine-cropmark cine-cropmark--tr" aria-hidden="true" />
      <span className="cine-cropmark cine-cropmark--bl" aria-hidden="true" />
      <span className="cine-cropmark cine-cropmark--br" aria-hidden="true" />
      <div className="cine-hud" aria-hidden="true">
        <span className="cine-hud__rec">REC</span>
        <span className="cine-hud__timecode">{timecode}</span>
        <span className="cine-hud__spacer" />
        <span className="cine-hud__frame">{String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span>
      </div>
    </>
  );
}

function EventModal({ event, onClose }) {
  const { t, isRtl } = useI18n();
  const modalRef = useRef(null);
  const hasPhotos = Array.isArray(event.photos) && event.photos.length > 0;

  useModalAccessibility({ panelRef: modalRef, onClose });

  const meta = t(`events.items.${event.slug}.meta`);
  const description = t(`events.items.${event.slug}.description`);
  const role = t(`events.items.${event.slug}.role`);

  return (
    <div className="event-modal" onClick={onClose}>
      <div
        className="event-modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-modal-title"
        onClick={(clickEvent) => clickEvent.stopPropagation()}
        ref={modalRef}
      >
        <button
          type="button"
          className="event-modal__close"
          aria-label={t('common.closeEvent')}
          onClick={onClose}
        >
          ×
        </button>

        <div className="event-modal__content">
          <div className="event-modal__details modal-scroll-region">
            <p className="event-card__meta">
              <MixedText text={meta} isRtl={isRtl} />
            </p>
            <h3 id="event-modal-title" className="event-modal__title">
              <MixedText text={event.title} isRtl={isRtl} />
            </h3>

            <div className="event-modal__text-group">
              {description ? (
                <>
                  <h4 className="event-modal__section-label">{t('common.eventOverview')}</h4>
                  <p className="event-modal__description">
                    {renderProjectLinksInText(description, onClose, isRtl)}
                  </p>
                </>
              ) : (
                <p className="event-modal__description event-modal__description--muted">{t('common.overviewSoon')}</p>
              )}
            </div>

            <div className="event-modal__text-group">
              {role ? (
                <>
                  <h4 className="event-modal__section-label">{t('common.myRole')}</h4>
                  <p className="event-modal__description">
                    {renderProjectLinksInText(role, onClose, isRtl)}
                  </p>
                </>
              ) : (
                <p className="event-modal__description event-modal__description--muted">{t('common.roleSoon')}</p>
              )}
            </div>
          </div>

          <div className="event-modal__gallery modal-scroll-region">
            <CinematicGallery
              items={hasPhotos ? event.photos : []}
              variant="event"
              altBuilder={(photo, i) => `${event.title} - ${i + 1}`}
              labels={{
                play: t('common.play'),
                pause: t('common.pause'),
                prev: t('common.previousPhoto'),
                next: t('common.nextPhoto'),
                viewPhoto: t('common.viewPhoto'),
                noPhotos: t('common.noPhotos'),
                stage: `${event.title} — ${t('sections.events')}`,
                thumbStrip: `${event.title} — ${t('common.photoGallery')}`,
              }}
              renderSlideOverlay={(photo, i, layer) => (layer === 'in' && hasPhotos ? <EventHud index={i} count={event.photos.length} /> : null)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Events() {
  const { t, isRtl } = useI18n();
  const [activeEvent, setActiveEvent] = useState(null);

  useEffect(() => {
    const syncEventFromHash = () => {
      const hash = window.location.hash;
      if (!hash.startsWith('#event-')) {
        return;
      }

      const slug = hash.replace('#event-', '');
      const matchedEvent = ALL_EVENTS.find((event) => event.slug === slug);

      if (matchedEvent) {
        setActiveEvent(matchedEvent);
        scrollToId('events');
      }
    };

    syncEventFromHash();
    window.addEventListener('hashchange', syncEventFromHash);

    return () => window.removeEventListener('hashchange', syncEventFromHash);
  }, []);

  return (
    <div id="events" className="container events">
      <h2 className="section__title">{t('sections.events')}</h2>

      <div className="events__organized">
        {ORGANIZED_EVENTS.map((event) => {
          const meta = t(`events.items.${event.slug}.meta`);
          const preview = t(`events.items.${event.slug}.preview`);

          return (
            <button
              type="button"
              key={event.slug}
              className="events-card"
              aria-haspopup="dialog"
              aria-expanded={activeEvent?.slug === event.slug}
              onClick={() => setActiveEvent(event)}
            >
              <span className="events-card__meta">
                <MixedText text={meta} isRtl={isRtl} />
              </span>
              <h3 className="events-card__title">
                <MixedText text={event.title} isRtl={isRtl} />
              </h3>
              <p className="events-card__description">
                <MixedText text={preview || t('common.detailsSoon')} isRtl={isRtl} />
              </p>
            </button>
          );
        })}
      </div>

      <div className="events__other">
        <h3 className="events__subheading">{t('sections.alsoParticipated')}</h3>
        <ul className="events__list">
          {ORDERED_PARTICIPATED_EVENTS.map((event) => {
            const meta = t(`events.items.${event.slug}.meta`);

            return (
              <li key={event.slug} className="events__list-item">
                <button
                  type="button"
                  className="events__list-button"
                  aria-haspopup="dialog"
                  aria-expanded={activeEvent?.slug === event.slug}
                  onClick={() => setActiveEvent(event)}
                >
                  <span className="events__list-name">
                    <MixedText text={event.title} isRtl={isRtl} />
                  </span>
                  <span className="events__list-meta">
                    <MixedText text={meta} isRtl={isRtl} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Portaled to <body>: nested inside this section's `.container`
          (position: relative + z-index: 1) the fixed modal was trapped in that
          stacking context, so later sections painted over it. */}
      {activeEvent && createPortal(
        <ModalErrorBoundary
          onClose={() => setActiveEvent(null)}
          message={t('common.viewLoadError')}
          closeLabel={t('common.close')}
        >
          <EventModal event={activeEvent} onClose={() => setActiveEvent(null)} />
        </ModalErrorBoundary>,
        document.body,
      )}
    </div>
  );
}
