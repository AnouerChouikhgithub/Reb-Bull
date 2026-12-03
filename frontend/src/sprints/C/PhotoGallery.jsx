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

  // Warm the two neighbours at the same 1280 px size the stage uses. The
  // original uploads are never part of the build, so nothing larger can load.
  useEffect(() => {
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
  }, [currentIndex, total]);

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
              src={current.src}
              width={SLIDE_WIDTH}
              height={SLIDE_HEIGHT}
              alt={t(current.altKey)}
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
