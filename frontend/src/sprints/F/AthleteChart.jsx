import { useI18n } from '../../i18n/I18nProvider';

const MAX = 12;

/**
 * Career chart: the accessible table is the source of truth; the bars are
 * decorative and colour-blind-safe (one hue, values in the table). Nothing on
 * the home page — the chart belongs to the athlete page, where it answers a
 * real question ("how has this pilot progressed?").
 */
export default function AthleteChart({ athlete, name }) {
  const { t, language } = useI18n();
  const results = athlete.results ?? [];
  const top = Math.max(MAX, ...results.map((row) => row.podiums));
  const number = new Intl.NumberFormat(language);

  return (
    <section className="se-chart" aria-labelledby="se-chart-title">
      <div className="se-chart__head">
        <h2 id="se-chart-title" className="se-chart__title">
          {t('sprintG.chart.title')}
        </h2>
        <p className="se-chart__intro">
          {t('sprintG.chart.intro').replace('{name}', name)}
        </p>
      </div>

      <div className="se-chart__plot" aria-hidden="true">
        {results.map((row) => (
          <span key={row.season} className="se-chart__column">
            <span
              className="se-chart__bar"
              style={{ blockSize: `${Math.round((row.podiums / top) * 100)}%` }}
            />
            <span className="se-chart__value">{number.format(row.podiums)}</span>
          </span>
        ))}
      </div>

      <table className="se-chart__table">
        <caption className="se-chart__caption">{t('sprintG.chart.caption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('sprintG.chart.season')}</th>
            <th scope="col">{t('sprintG.chart.podiums')}</th>
          </tr>
        </thead>
        <tbody>
          {results.map((row) => (
            <tr key={row.season}>
              <th scope="row">{row.season}</th>
              <td>{number.format(row.podiums)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="se-chart__note">{t('sprintG.chart.note')}</p>
    </section>
  );
}
