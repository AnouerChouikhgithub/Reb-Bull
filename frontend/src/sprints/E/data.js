import clip from './media/dawn-line.webm?url';

// Original, fictional content for the home page. Display copy lives in
// src/i18n/parts/E.<lang>.json; these arrays only carry stable ids and the
// scene each card uses.
export const VIDEOS = [
  { id: 'dawn-line', scene: 'thermals', src: clip },
  { id: 'ridge-run', scene: 'ridge', src: clip },
  { id: 'night-gates', scene: 'summit', src: clip },
];
