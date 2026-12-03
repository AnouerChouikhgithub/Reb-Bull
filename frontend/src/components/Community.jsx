import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../i18n/I18nProvider';
import MixedText from './MixedText';
import WebpImage from './WebpImage';
import useModalAccessibility from '../hooks/useModalAccessibility';
import usePhotoCycle from '../hooks/usePhotoCycle';
import CinematicGallery from './gallery/CinematicGallery';
import ChapterConstellation from './gallery/ChapterConstellation';
import ModalErrorBoundary from './ModalErrorBoundary';
import { scrollToId } from '../motion/lenisStore';
import { photoSrc } from '../lib/photoSrc';
import { CLUBS, getRelatedEventYear } from '../data/communities';


/**
 * Card media: auto-cycling photos (events-card design language), with the
 * club logo as a small badge. Clubs without photos get their logo on a
 * gradient tile so the grid keeps a consistent rhythm.
 *
 * Cycling pauses off-screen, when the tab is hidden, and under reduced
 * motion (see usePhotoCycle); the incoming photo crossfades over the
 * previous one so there is never a blank frame.
 */
const CARD_PHOTO_INTERVAL_MS = 3000;
const CARD_PHOTO_FADE_MS = 600;

function CommunityCardMedia({ club }) {
  const photos = Array.isArray(club.photos) ? club.photos : [];
  const hostRef = useRef(null);
  const index = usePhotoCycle(photos.length, hostRef, CARD_PHOTO_INTERVAL_MS);
  const [previousIndex, setPreviousIndex] = useState(null);

  // Keep the previous photo mounted under the incoming one for the fade.
  useEffect(() => {
    if (photos.length < 2) return undefined;
    setPreviousIndex((index + photos.length - 1) % photos.length);
    const timerId = window.setTimeout(() => setPreviousIndex(null), CARD_PHOTO_FADE_MS);
    return () => window.clearTimeout(timerId);
  }, [index, photos.length]);

  // Warm the next thumb so the crossfade never shows a half-loaded image.
  useEffect(() => {
    if (photos.length < 2) return undefined;
    const nextSrc = photoSrc(photos[(index + 1) % photos.length], 'thumb');
    const image = new Image();
    image.decoding = 'async';
    image.src = encodeURI(nextSrc);
    return undefined;
  }, [index, photos]);

  if (!photos.length) {
    return (
      <span className="community-card__media community-card__media--logo" aria-hidden="true">
        <WebpImage src={club.logo} alt="" className="community-card__media-logo" />
      </span>
    );
  }

  return (
    <span className="community-card__media" ref={hostRef} aria-hidden="true">
      {previousIndex !== null && previousIndex !== index && (
        <WebpImage
          className="community-card__media-photo"
          src={photos[previousIndex]}
          alt=""
          size="thumb"
        />
      )}
      <WebpImage
        key={photos[index]}
        className="community-card__media-photo is-active"
        src={photos[index]}
        alt=""
        size="thumb"
      />
      <WebpImage src={club.logo} alt="" className="community-card__media-badge" />
    </span>
  );
}

/** Extracts the leading year from an i18n "since" string (e.g. "Since 2024"). */
const sinceYear = (since) => {
  const match = typeof since === 'string' ? since.match(/\d{4}/) : null;
  return match ? match[0] : '';
};

function CommunityModal({ community, onClose, initialChapter = null }) {
  const { t, isRtl } = useI18n();
  const modalRef = useRef(null);
  const [activeChapter, setActiveChapter] = useState(initialChapter);
  const hasPhotos = Array.isArray(community.photos) && community.photos.length > 0;
  const closeChapter = useCallback(() => setActiveChapter(null), []);

  useModalAccessibility({ panelRef: modalRef, onClose });

  const since = t(`community.items.${community.slug}.since`);
  const location = t(`community.items.${community.slug}.location`);
  const description = t(`community.items.${community.slug}.description`);

  useEffect(() => {
    setActiveChapter(initialChapter ?? null);
  }, [community.slug, initialChapter]);

  const stageCaption = hasPhotos ? (
    <p className="cine-caption" aria-hidden="true">
      <span className="cine-caption__name">{community.name}</span>
      <span className="cine-caption__year">{sinceYear(since) || ''}</span>
    </p>
  ) : null;

  return (
    <div className="event-modal" onClick={onClose}>
      <div
        className="event-modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="community-modal-title"
        onClick={(event) => event.stopPropagation()}
        ref={modalRef}
      >
        <button
          type="button"
          className="event-modal__close"
          aria-label={t('common.closeCommunity')}
          onClick={onClose}
        >
          ×
        </button>

        <div className="event-modal__content">
          <div className="event-modal__details modal-scroll-region">
            <p className="event-card__meta">
              <MixedText text={since} isRtl={isRtl} />
            </p>
            <h3 id="community-modal-title" className="event-modal__title">
              <MixedText text={community.fullName || community.name} isRtl={isRtl} />
            </h3>

            <div className="event-modal__text-group">
              <h4 className="event-modal__section-label">{t('common.description')}</h4>
              <p className="event-modal__description">
                <MixedText text={description} isRtl={isRtl} />
              </p>
            </div>

            {community.chapterLogos?.length ? (
              <div className="event-modal__text-group">
                <h4 className="event-modal__section-label">{t('common.chapters')}</h4>
                <div className="community-modal__chapter-logos" aria-label={`${community.name} — ${t('common.chapters')}`}>
                  {community.chapterLogos.map((chapterLogo) => (
                    <button
                      key={`${community.slug}-${chapterLogo.name}`}
                      type="button"
                      className="community-modal__chapter-logo"
                      title={chapterLogo.label || chapterLogo.name}
                      aria-label={`${t('common.openChapterDetails')}: ${chapterLogo.label || chapterLogo.name}`}
                      onClick={() => setActiveChapter(chapterLogo)}
                    >
                      <WebpImage src={chapterLogo.path} alt={`${community.name} ${chapterLogo.name} chapter logo`} />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="event-modal__text-group">
              <h4 className="event-modal__section-label">{t('common.location')}</h4>
              <p className="event-modal__description">
                <MixedText text={location || t('common.locationSoon')} isRtl={isRtl} />
              </p>
            </div>

            <div className="event-modal__text-group">
              <h4 className="event-modal__section-label">{t('common.eventsRelated')}</h4>
              {community.relatedEvents?.length ? (
                <ul className="community-modal__related-list">
                  {[...community.relatedEvents]
                    .sort((firstEvent, secondEvent) => {
                      const firstYear = getRelatedEventYear(firstEvent.slug);
                      const secondYear = getRelatedEventYear(secondEvent.slug);

                      if (secondYear !== firstYear) {
                        return secondYear - firstYear;
                      }

                      return firstEvent.title.localeCompare(secondEvent.title);
                    })
                    .map((event) => (
                      <li key={`${community.slug}-${event.slug}`} className="community-modal__related-item">
                        <button
                          type="button"
                          className="community-modal__related-button"
                          title={t('common.moreDetails')}
                          onClick={() => {
                            onClose();
                            window.location.hash = `#event-${event.slug}`;
                          }}
                        >
                          <span>{event.title}</span>
                        </button>
                      </li>
                    ))}
                </ul>
              ) : (
                <p className="event-modal__description event-modal__description--muted">{t('common.relatedSoon')}</p>
              )}
            </div>
          </div>

          <div className="event-modal__gallery community-modal__gallery modal-scroll-region">
            <CinematicGallery
              items={hasPhotos ? community.photos : []}
              variant="community"
              altBuilder={(photo, i) => `${community.name} — photo ${i + 1}`}
              labels={{
                play: t('common.play'),
                pause: t('common.pause'),
                prev: t('common.previousPhoto'),
                next: t('common.nextPhoto'),
                viewPhoto: t('common.viewPhoto'),
                noPhotos: t('common.noPhotos'),
                stage: `${community.name} — ${t('sections.community')}`,
                thumbStrip: `${community.name} — ${t('common.photoGallery')}`,
              }}
              caption={stageCaption}
              renderSlideOverlay={() => <div className="cine-polaroid-frame" aria-hidden="true" />}
            />
            <ChapterConstellation
              chapterLogos={community.chapterLogos}
              onOpenChapter={setActiveChapter}
            />
          </div>
        </div>
      </div>

      {activeChapter && (
        <ModalErrorBoundary
          onClose={closeChapter}
          message={t('common.viewLoadError')}
          closeLabel={t('common.close')}
        >
          <ChapterDetailModal chapter={activeChapter} onClose={closeChapter} />
        </ModalErrorBoundary>
      )}
    </div>
  );
}

function ChapterDetailModal({ chapter, onClose }) {
  const { t, isRtl } = useI18n();
  const modalRef = useRef(null);
  useModalAccessibility({ panelRef: modalRef, onClose });

  if (!chapter) {
    return null;
  }

  const handleClose = (event) => {
    event?.stopPropagation();
    onClose();
  };

  const chapterDesc = t(`community.chapters.${chapter.name.toLowerCase()}`);

  return (
    <div className="community-chapter-modal" onClick={handleClose}>
      <div
        className="community-chapter-modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="chapter-modal-title"
        onClick={(event) => event.stopPropagation()}
        ref={modalRef}
      >
        <button
          type="button"
          className="community-chapter-modal__close"
          aria-label={t('common.closeChapter')}
          onClick={handleClose}
        >
          ×
        </button>

        <div className="community-chapter-modal__content modal-scroll-region">
          <div className="community-chapter-modal__logo-wrap">
            <WebpImage src={chapter.path} alt={`${chapter.label || chapter.name} logo`} />
          </div>

          <div className="community-chapter-modal__text">
            <h4 id="chapter-modal-title" className="community-modal__section-label community-modal__section-label--chapter">
              <MixedText text={chapter.label || chapter.name} isRtl={isRtl} />
            </h4>
            <p className="community-modal__description">
              <MixedText text={chapterDesc} isRtl={isRtl} />
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Cross-section links (event descriptions → community modals) communicate via
// the 'open-community' CustomEvent; Community listens for it below. No window
// globals needed.

export default function Community() {
  const { t, isRtl } = useI18n();
  const [activeCommunity, setActiveCommunity] = useState(null);
  const [activeChapter, setActiveChapter] = useState(null);

  useEffect(() => {
    const syncCommunityFromHash = () => {
      const hash = window.location.hash;
      if (!hash.startsWith('#community-')) {
        return;
      }

      const [hashPath, queryString = ''] = hash.split('?');
      const slug = hashPath.replace('#community-', '');
      const chapterQuery = new URLSearchParams(queryString).get('chapter');
      const matchedCommunity = CLUBS.find((community) => community.slug === slug);

      if (matchedCommunity) {
        setActiveCommunity(matchedCommunity);
        const matchedChapter = matchedCommunity.chapterLogos?.find((chapter) => {
          if (!chapterQuery) {
            return false;
          }

          const chapterKey = chapter.name.toLowerCase();
          const chapterLabel = (chapter.label || chapter.name).toLowerCase();
          return chapterKey === chapterQuery.toLowerCase() || chapterLabel.includes(chapterQuery.toLowerCase());
        });

        setActiveChapter(matchedChapter ?? null);
        scrollToId('community');
      }
    };

    const openCommunityFromEvent = (event) => {
      const slug = event.detail?.slug;
      if (!slug) {
        return;
      }

      const matchedCommunity = CLUBS.find((community) => community.slug === slug);
      if (!matchedCommunity) {
        return;
      }

      const chapterName = event.detail?.chapter;
      const matchedChapter = chapterName
        ? matchedCommunity.chapterLogos?.find((chapter) => {
            const chapterKey = chapter.name.toLowerCase();
            const chapterLabel = (chapter.label || chapter.name).toLowerCase();
            return chapterKey === chapterName.toLowerCase() || chapterLabel.includes(chapterName.toLowerCase());
          })
        : null;

      setActiveCommunity(matchedCommunity);
      setActiveChapter(matchedChapter ?? null);
      scrollToId('community');
    };

    syncCommunityFromHash();
    window.addEventListener('hashchange', syncCommunityFromHash);
    window.addEventListener('open-community', openCommunityFromEvent);

    return () => {
      window.removeEventListener('hashchange', syncCommunityFromHash);
      window.removeEventListener('open-community', openCommunityFromEvent);
    };
  }, []);

  return (
    <div id="community" className="container">
      <h2 className="section__title">{t('sections.community')}</h2>
      <div className="community__grid">
        {CLUBS.map((club) => {
          const title = t(`community.items.${club.slug}.title`);
          const since = t(`community.items.${club.slug}.since`);

          return (
            <button
              key={club.slug}
              type="button"
              className="community-card"
              aria-haspopup="dialog"
              aria-expanded={activeCommunity?.slug === club.slug}
              onClick={() => {
                setActiveCommunity(club);
                setActiveChapter(null);
              }}
            >
            <CommunityCardMedia club={club} />
            <span className="events-card__meta">
              <MixedText text={since} isRtl={isRtl} />
            </span>
            <span className="community-card__name">
              <MixedText text={club.name} isRtl={isRtl} />
            </span>
            <span className="community-card__detail">
              <MixedText text={title} isRtl={isRtl} />
            </span>
            </button>
          );
        })}
      </div>

      {/* Portaled to <body>: nested inside this section's `.container`
          (position: relative + z-index: 1) the fixed modal was trapped in that
          stacking context, so later sections (e.g. Events) painted over it. */}
      {activeCommunity && createPortal(
        <ModalErrorBoundary
          onClose={() => {
            setActiveCommunity(null);
            setActiveChapter(null);
          }}
          message={t('common.viewLoadError')}
          closeLabel={t('common.close')}
        >
          <CommunityModal
            community={activeCommunity}
            initialChapter={activeChapter}
            onClose={() => {
              setActiveCommunity(null);
              setActiveChapter(null);
            }}
          />
        </ModalErrorBoundary>,
        document.body,
      )}
    </div>
  );
}
