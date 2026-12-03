import { useCallback, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DISCIPLINES } from '../../data/disciplines';
import { EVENTS } from '../../data/events';
import { buildSearchIndex } from '../../data/editorial';
import { useI18n } from '../../i18n/I18nProvider';
import { CloseIcon, SearchIcon } from './icons';
import useDialogFocus from './useDialogFocus';

const SECTION_ENTRIES = [
  ['navChallenge', '#hero'],
  ['navDisciplines', '#disciplines'],
  ['navGallery', '#gallery'],
  ['navEvents', 'events'],
  ['navContact', 'contact'],
];

const normalize = (value, language) =>
  String(value)
    .toLocaleLowerCase(language)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/**
 * Header search: sections, the six stories and the six athletes, all from the
 * same data the pages use. The results are real URLs, so ⌘/ctrl-click works.
 */
export default function SearchDialog({ onClose }) {
  const { t, language } = useI18n();
  const [query, setQuery] = useState('');
  const panelRef = useRef(null);

  const close = useCallback(() => {
    onClose();
  }, [onClose]);

  useDialogFocus(true, panelRef, close);

  const entries = useMemo(
    () => [
      ...SECTION_ENTRIES.map(([key, target]) => ({
        group: 'sections',
        label: t(`sprintA.header.${key}`),
        meta: '',
        href: target.startsWith('#') ? `/${language}/${target}` : `/${language}/${target}`,
      })),
      ...DISCIPLINES.map((discipline) => ({
        group: 'disciplines',
        label: t(`sprintB.disciplines.${discipline.id}.name`),
        meta: t(`sprintB.levels.${discipline.level}`),
        href: `/${language}/#disciplines`,
      })),
      ...EVENTS.map((event) => ({
        group: 'events',
        label: t(`sprintD.events.${event.id}.title`),
        meta: t(`sprintD.status.${event.status}`),
        href: `/${language}/events/${event.id}`,
      })),
      ...buildSearchIndex(t).map((entry) => ({
        group: entry.type,
        label: entry.title,
        meta: entry.meta,
        href: `/${language}/${entry.type}/${entry.slug}`,
      })),
    ],
    [t, language],
  );

  const needle = normalize(query.trim(), language);
  const results = useMemo(() => {
    if (!needle) {
      return entries.filter((entry) => entry.group === 'sections');
    }
    return entries
      .filter((entry) =>
        normalize(`${entry.label} ${entry.meta}`, language).includes(needle),
      )
      .slice(0, 8);
  }, [entries, language, needle]);

  const groupLabel = {
    sections: 'sprintG.searchGroups.sections',
    disciplines: 'sprintG.searchGroups.disciplines',
    events: 'sprintG.searchGroups.events',
    story: 'sprintG.searchGroups.story',
    athlete: 'sprintG.searchGroups.athlete',
  };

  return createPortal(
    <div
      className="search-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="site-search-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="search-overlay__panel" ref={panelRef} tabIndex={-1}>
        <div className="search-overlay__top">
          <h2 className="search-overlay__title" id="site-search-title">
            {t('sprintA.search.title')}
          </h2>
          <button
            type="button"
            className="search-overlay__close"
            aria-label={t('sprintA.search.close')}
            onClick={close}
          >
            <CloseIcon />
          </button>
        </div>

        <form role="search" onSubmit={(event) => event.preventDefault()}>
          <label className="search-overlay__field">
            <span className="sa-visually-hidden">{t('sprintA.search.label')}</span>
            <SearchIcon className="search-overlay__icon" />
            <input
              className="search-overlay__input"
              type="search"
              value={query}
              placeholder={t('sprintA.search.placeholder')}
              autoComplete="off"
              data-dialog-autofocus
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </form>

        <p className="search-overlay__count" role="status" aria-live="polite">
          {t('sprintA.search.resultsLabel')} · {results.length}
        </p>

        {results.length > 0 ? (
          <ul className="search-overlay__list">
            {results.map((entry) => (
              <li key={`${entry.group}-${entry.href}-${entry.label}`} className="search-overlay__item">
                <a className="search-overlay__link" href={entry.href} onClick={close}>
                  <span>{entry.label}</span>
                  <span className="search-overlay__meta">
                    {t(groupLabel[entry.group] ?? 'sprintG.searchGroups.sections')}
                    {entry.meta ? ` · ${entry.meta}` : ''}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="search-overlay__empty">{t('sprintA.search.noResults')}</p>
        )}

        <p className="search-overlay__hint">{t('sprintA.search.hint')}</p>
      </div>
    </div>,
    document.body,
  );
}
