import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import {
  galleryImages,
  SLIDE_WIDTH,
  SLIDE_HEIGHT,
  THUMB_WIDTH,
  THUMB_HEIGHT,
} from './galleryImages';
import './gallery.css';

export default function PhotoGallery() {
  const { t } = useI18n();
  const [currentIndex, setCurrentIndex] = useState(0);
  // Without IntersectionObserver (prerender, old browsers) the gallery warms
  // its neighbours straight away, as before.
  // Starts false on the server and in the browser alike, so the prerendered
  // markup (a 320 px photo) hydrates without a mismatch. A browser without
  // IntersectionObserver turns the full slide on from the effect below.
  const [nearViewport, setNearViewport] = useState(false);
  const stageRef = useRef(null);
  const total = galleryImages.length;
  const current = galleryImages[currentIndex];
  const counter = `${String(currentIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;

  const goTo = useCallback(
    (next) => {
      setCurrentIndex(((next % total) + total) % total);
    },
    [total],
  );

  // The stage sits far below the fold, and a browser's own lazy threshold can
  // still be several thousand pixels down. So the static markup shows the
  // 320 px thumbnail (a real photo for no-JavaScript readers, already needed
  // by the thumb rail) and the 1280 px slide is requested only once the
  // gallery is 320 px from the viewport. width/height and the CSS aspect-ratio
  // reserve the box, so swapping the source shifts nothing.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      setNearViewport(true);
      return undefined;
    }
    if (nearViewport) return undefined;
    const stage = stageRef.current;
    if (!stage) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: '320px 0px' },
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, [nearViewport]);

  // Warm the two neighbours at the same 1280 px size the stage uses, once the
  // gallery is close. The originals are never part of the build.
  useEffect(() => {
    if (!nearViewport) return undefined;
    const preloaded = [currentIndex - 1, currentIndex + 1].map((position) => {
      const image = new Image();
      image.decoding = 'async';
      image.src = galleryImages[(position + total) % total].src;
      return image;
    });
    return () => {
      preloaded.forEach((image) => {
        image.onload = null;
        image.onerror = null;
      });
    };
  }, [currentIndex, total, nearViewport]);

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(currentIndex + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(currentIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goTo(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      goTo(total - 1);
    }
  };

  return (
    <section className="gallery" id="gallery" aria-labelledby="gallery-title">
      <div className="container gallery__inner">
        <header className="gallery__header">
          <p className="gallery__eyebrow">{t('gallery.eyebrow')}</p>
          <h2 className="gallery__title" id="gallery-title">
            {t('gallery.title')}
          </h2>
          <p className="gallery__intro">{t('gallery.intro')}</p>
        </header>

        <div
          className="gallery__stage"
          role="group"
          aria-roledescription={t('gallery.carousel')}
          aria-label={t('gallery.title')}
          tabIndex={-1}
          ref={stageRef}
          onKeyDown={handleKeyDown}
        >
          <figure className="gallery__figure">
            <img
              key={current.id}
              className="gallery__image"
              src={nearViewport ? current.src : current.thumb}
              width={SLIDE_WIDTH}
              height={SLIDE_HEIGHT}
              alt={t(current.altKey)}
              loading="lazy"
              decoding="async"
            />
            <figcaption className="gallery__caption" aria-live="polite">
              <span className="gallery__caption-text">
                <span className="gallery__caption-title">{t(current.titleKey)}</span>
                <span className="gallery__caption-place">{t(current.placeKey)}</span>
              </span>
              <span className="gallery__caption-index">{counter}</span>
            </figcaption>
          </figure>

          <button
            type="button"
            className="gallery__arrow gallery__arrow--prev"
            aria-label={t('gallery.previous')}
            onClick={() => goTo(currentIndex - 1)}
          >
            <span aria-hidden="true">&#8592;</span>
          </button>
          <button
            type="button"
            className="gallery__arrow gallery__arrow--next"
            aria-label={t('gallery.next')}
            onClick={() => goTo(currentIndex + 1)}
          >
            <span aria-hidden="true">&#8594;</span>
          </button>
        </div>

        <ul className="gallery__thumbs">
          {galleryImages.map((image, index) => (
            <li key={image.id}>
              <button
                type="button"
                className={`gallery__thumb${index === currentIndex ? ' is-current' : ''}`}
                aria-label={`${t('gallery.showSlide')} ${index + 1} — ${t(image.titleKey)}`}
                aria-current={index === currentIndex ? 'true' : undefined}
                onClick={() => goTo(index)}
              >
                <img
                  src={image.thumb}
                  width={THUMB_WIDTH}
                  height={THUMB_HEIGHT}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </button>
            </li>
          ))}
        </ul>

        <p className="gallery__credits">{t('gallery.creditNote')}</p>
      </div>
    </section>
  );
}
