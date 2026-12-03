import thermals1280 from './images/thermals-1280.webp?no-inline';
import thermals320 from './images/thermals-320.webp?no-inline';
import delta1280 from './images/delta-1280.webp?no-inline';
import delta320 from './images/delta-320.webp?no-inline';
import murmuration1280 from './images/murmuration-1280.webp?no-inline';
import murmuration320 from './images/murmuration-320.webp?no-inline';
import ridge1280 from './images/ridge-1280.webp?no-inline';
import ridge320 from './images/ridge-320.webp?no-inline';
import summit1280 from './images/summit-1280.webp?no-inline';
import summit320 from './images/summit-320.webp?no-inline';
import cliffs1280 from './images/cliffs-1280.webp?no-inline';
import cliffs320 from './images/cliffs-320.webp?no-inline';

// Every slide ships exactly two exported widths: 320 px for the thumbnail rail
// and 1280 px for the stage. Full-resolution originals are never published.
export const SLIDE_WIDTH = 1280;
export const SLIDE_HEIGHT = 691;
export const THUMB_WIDTH = 320;
export const THUMB_HEIGHT = 173;

export const galleryImages = [
  {
    id: 'thermals',
    src: thermals1280,
    thumb: thermals320,
    titleKey: 'gallery.slides.thermals.title',
    placeKey: 'gallery.slides.thermals.place',
    altKey: 'gallery.slides.thermals.alt',
  },
  {
    id: 'delta',
    src: delta1280,
    thumb: delta320,
    titleKey: 'gallery.slides.delta.title',
    placeKey: 'gallery.slides.delta.place',
    altKey: 'gallery.slides.delta.alt',
  },
  {
    id: 'murmuration',
    src: murmuration1280,
    thumb: murmuration320,
    titleKey: 'gallery.slides.murmuration.title',
    placeKey: 'gallery.slides.murmuration.place',
    altKey: 'gallery.slides.murmuration.alt',
  },
  {
    id: 'ridge',
    src: ridge1280,
    thumb: ridge320,
    titleKey: 'gallery.slides.ridge.title',
    placeKey: 'gallery.slides.ridge.place',
    altKey: 'gallery.slides.ridge.alt',
  },
  {
    id: 'summit',
    src: summit1280,
    thumb: summit320,
    titleKey: 'gallery.slides.summit.title',
    placeKey: 'gallery.slides.summit.place',
    altKey: 'gallery.slides.summit.alt',
  },
  {
    id: 'cliffs',
    src: cliffs1280,
    thumb: cliffs320,
    titleKey: 'gallery.slides.cliffs.title',
    placeKey: 'gallery.slides.cliffs.place',
    altKey: 'gallery.slides.cliffs.alt',
  },
];
