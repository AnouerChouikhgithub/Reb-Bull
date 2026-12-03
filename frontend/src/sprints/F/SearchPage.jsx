import { useMemo, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import { buildSearchIndex } from '../../data/editorial';
import { filterEntries, normalizeSearch } from './searchUtils';
import './editorial.css';

/**
 * Search over the same six stories and six athletes the rest of the site uses.
 * The index is built from the content module, not fetched: there is no second
 * index to go stale, and the page renders during the prerender too.
 */
export default function SearchPage() {
  const { t, language } = useI18n();
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  const entries = useMemo(() => buildSearchIndex(t), [t]);
  const trimmed = query.trim();
  const needle = normalizeSearch(trimmed);
  const results = filterEntries(entries, trimmed);
  const countLabel =
    results.length === 1
      ? t('sprintF.search.countOne')
      : `${results.length} ${t('sprintF.search.countMany')}`;

  const clear = () => {
    setQuery('');
    inputRef.current?.focus();
  };

  return (
    <section className="se-search" aria-labelledby="se-search-title">
      <div className="se-search__inner sa-container">
        <p className="se-eyebrow">{t('sprintF.search.eyebrow')}</p>
        <h1 id="se-search-title" className="se-search__title">
          {t('sprintF.search.title')}
        </h1>
        <p className="se-search__intro">{t('sprintF.search.intro')}</p>

        <form className="se-search__form" role="search" onSubmit={(event) => event.preventDefault()}>
          <label className="se-search__label" htmlFor="se-search-input">
            {t('sprintF.search.label')}
          </label>
          <div className="se-search__controls">
            <input
              ref={inputRef}
              id="se-search-input"
              className="se-search__input"
              type="search"
              value={query}
              placeholder={t('sprintF.search.placeholder')}
              autoComplete="off"
              aria-describedby="se-search-status"
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <button type="button" className="se-search__clear" onClick={clear}>
                {t('sprintF.search.clear')}
              </button>
            )}
          </div>
        </form>

        <p id="se-search-status" className="se-search__status" role="status" aria-live="polite">
          {needle ? countLabel : t('sprintF.search.hint')}
        </p>

        {needle && (
          <p className="se-search__echo">
            {t('sprintF.search.queryEcho')} <q>{trimmed}</q>
          </p>
        )}

        {needle && results.length > 0 && (
          <ul className="se-search__results">
            {results.map((entry) => (
              <li className="se-search__result" key={`${entry.type}-${entry.slug}`}>
                <a href={`/${language}/${entry.type}/${entry.slug}`}>
                  <span className="se-search__type">
                    {entry.type === 'story'
                      ? t('sprintF.search.typeStory')
                      : t('sprintF.search.typeAthlete')}
                  </span>
                  <span className="se-search__result-title">{entry.title}</span>
                  <span className="se-search__summary">{entry.summary}</span>
                  <span className="se-search__meta">{entry.meta}</span>
                </a>
              </li>
            ))}
          </ul>
        )}

        {needle && results.length === 0 && (
          <div className="se-search__empty">
            <h2>{t('sprintF.search.empty')}</h2>
            <p>{t('sprintF.search.emptyHint')}</p>
            <button type="button" className="se-search__clear" onClick={clear}>
              {t('sprintF.search.clear')}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
