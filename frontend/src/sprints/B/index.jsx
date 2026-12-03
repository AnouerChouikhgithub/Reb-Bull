import { Suspense, lazy, useMemo, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import { DISCIPLINES } from '../../data/disciplines';
import './disciplines.css';

const DetailView = lazy(() => import('../../components/DetailView'));

/** Sprint B — disciplines catalogue with a level filter. */
export default function Disciplines() {
  const { t } = useI18n();
  const [level, setLevel] = useState('all');
  const [selected, setSelected] = useState(null);

  const levels = useMemo(
    () => ['all', ...Array.from(new Set(DISCIPLINES.map((item) => item.level)))],
    [],
  );

  const visible = useMemo(
    () => (level === 'all' ? DISCIPLINES : DISCIPLINES.filter((item) => item.level === level)),
    [level],
  );

  const openDetail = (discipline) => {
    setSelected({
      name: t(`sprintB.disciplines.${discipline.id}.name`),
      level: t(`sprintB.levels.${discipline.level}`),
      description: t(`sprintB.disciplines.${discipline.id}.description`),
      tags: discipline.tags.map((tag) => t(`sprintB.tags.${tag}`)),
    });
  };

  return (
    <section id="disciplines" className="disciplines" aria-labelledby="disciplines-title">
      <div className="container">
        <header className="disciplines__header">
          <p className="disciplines__eyebrow">{t('sprintB.eyebrow')}</p>
          <h2 id="disciplines-title" className="disciplines__title">
            {t('sprintB.title')}
          </h2>
          <p className="disciplines__intro">{t('sprintB.intro')}</p>
        </header>

        <div className="disciplines__filters">
          <label className="disciplines__field" htmlFor="discipline-level-filter">
            <span>{t('sprintB.filterLabel')}</span>
            <select
              id="discipline-level-filter"
              value={level}
              onChange={(event) => setLevel(event.target.value)}
            >
              {levels.map((value) => (
                <option key={value} value={value}>
                  {t(`sprintB.levels.${value}`)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <ul className="disciplines__grid">
          {visible.map((discipline) => {
            const name = t(`sprintB.disciplines.${discipline.id}.name`);
            return (
              <li key={discipline.id}>
                <button
                  type="button"
                  className="discipline-card"
                  aria-label={`${t('sprintB.openDetails')} — ${name}`}
                  onClick={() => openDetail(discipline)}
                >
                  <span className="discipline-card__level">
                    {t(`sprintB.levels.${discipline.level}`)}
                  </span>
                  <h3 className="discipline-card__name">{name}</h3>
                  <p className="discipline-card__summary">
                    {t(`sprintB.disciplines.${discipline.id}.summary`)}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {selected && (
        <Suspense fallback={<p className="disciplines__loading" role="status" aria-live="polite">{t('detail.loading')}</p>}>
          <DetailView kind="discipline" item={selected} onClose={() => setSelected(null)} />
        </Suspense>
      )}
    </section>
  );
}
