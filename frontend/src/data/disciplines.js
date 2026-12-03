// Original, fictional discipline data for the "Prends tes ailes" challenge.
// Display text lives in src/i18n/parts/B.<lang>.json so every locale can
// translate it; this module only keeps stable ids used for filtering.

export const DISCIPLINES = [
  { id: 'aerobatics', level: 'advanced', tags: ['precision', 'solo', 'judged'] },
  { id: 'paragliding', level: 'beginner', tags: ['free-flight', 'outdoor', 'weather'] },
  { id: 'skydiving', level: 'licensed', tags: ['freefall', 'canopy', 'licensed'] },
  { id: 'paramotor', level: 'intermediate', tags: ['powered', 'portable', 'solo'] },
  { id: 'gliding', level: 'club', tags: ['sailplane', 'thermals', 'club'] },
  { id: 'drone-racing', level: 'all-levels', tags: ['fpv', 'racing', 'arena'] },
];
