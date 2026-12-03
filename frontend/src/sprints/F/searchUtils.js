/** Case- and accent-insensitive comparison used by the static index search. */
export function normalizeSearch(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Results whose title, summary or metadata contains the query. */
export function filterEntries(entries, query) {
  const needle = normalizeSearch(query);
  if (!needle) return [];

  return entries.filter((entry) =>
    normalizeSearch(`${entry.title} ${entry.summary} ${entry.meta}`).includes(needle),
  );
}
