import hero320 from './images/dawn-hero-320.webp?no-inline';
import hero640 from './images/dawn-hero-640.webp?no-inline';
import hero1280 from './images/dawn-hero-1280.webp?no-inline';

import cliffs320 from './images/cliffs-320.webp?no-inline';
import cliffs640 from './images/cliffs-640.webp?no-inline';
import delta320 from './images/delta-320.webp?no-inline';
import delta640 from './images/delta-640.webp?no-inline';
import murmuration320 from './images/murmuration-320.webp?no-inline';
import murmuration640 from './images/murmuration-640.webp?no-inline';
import ridge320 from './images/ridge-320.webp?no-inline';
import ridge640 from './images/ridge-640.webp?no-inline';
import summit320 from './images/summit-320.webp?no-inline';
import summit640 from './images/summit-640.webp?no-inline';
import thermals320 from './images/thermals-320.webp?no-inline';
import thermals640 from './images/thermals-640.webp?no-inline';

/**
 * Every image object is the same shape so <ResponsiveImage> can stay dumb:
 * { src, srcSet, width, height }. `src` is the mid-width fallback; browsers
 * that support srcset pick from the set. Only the exported widths exist —
 * full-resolution originals are never part of the build.
 */
const scene = (small, medium) => ({
  src: medium,
  srcSet: `${small} 320w, ${medium} 640w`,
  width: 640,
  height: 346,
});

export const HERO = {
  src: hero640,
  srcSet: `${hero320} 320w, ${hero640} 640w, ${hero1280} 1280w`,
  width: 1280,
  height: 692,
};

export const SCENES = {
  cliffs: scene(cliffs320, cliffs640),
  delta: scene(delta320, delta640),
  murmuration: scene(murmuration320, murmuration640),
  ridge: scene(ridge320, ridge640),
  summit: scene(summit320, summit640),
  thermals: scene(thermals320, thermals640),
};

/** Shared sizes attribute for cards inside the 3-up rail. */
export const CARD_SIZES =
  '(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 86vw';
