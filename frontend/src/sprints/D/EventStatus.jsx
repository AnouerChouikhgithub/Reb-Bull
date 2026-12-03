import { useI18n } from '../../i18n/I18nProvider';
import { EVENT_STATUSES } from '../../data/events';

/**
 * The single status component of the events feature. Exactly four fixed
 * states; anything unexpected falls back to the announced state.
 */
export default function EventStatus({ status }) {
  const { t } = useI18n();
  const state = EVENT_STATUSES.includes(status) ? status : 'announced';

  return (
    <span className={`event-status event-status--${state}`}>
      <span className="event-status__dot" aria-hidden="true" />
      {t(`sprintD.status.${state}`)}
    </span>
  );
}
