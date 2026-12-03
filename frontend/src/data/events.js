// Original, fictional event data for the "Prends tes ailes" challenge.
// Display text lives in src/i18n/parts/D.<lang>.json; this module keeps the
// stable ids, instants and filter values.
//
// `start` is a UTC instant; `timeZone` is where the event happens, so the
// date block can show the real local time and time zone at any visitor
// location. `tab` decides the Upcoming/Past split (the calendar is fixed, so
// it does not drift with the visitor's clock).

export const EVENTS = [
  {
    id: 'night-flight-challenge',
    start: '2027-02-06T17:00:00Z',
    timeZone: 'Asia/Dubai',
    tab: 'upcoming',
    status: 'tickets',
    discipline: 'paramotor',
    city: 'dubai',
  },
  {
    id: 'spring-wing-festival',
    start: '2027-04-18T08:00:00Z',
    timeZone: 'Europe/Paris',
    tab: 'upcoming',
    status: 'tickets',
    discipline: 'paragliding',
    city: 'annecy',
  },
  {
    id: 'desert-gate-sprint',
    start: '2027-01-23T06:00:00Z',
    timeZone: 'Asia/Dubai',
    tab: 'upcoming',
    status: 'announced',
    discipline: 'paramotor',
    city: 'dubai',
  },
  {
    id: 'lake-line-soar',
    start: '2027-03-14T09:00:00Z',
    timeZone: 'Europe/Paris',
    tab: 'upcoming',
    status: 'sold-out',
    discipline: 'paragliding',
    city: 'annecy',
  },
  {
    id: 'glide-and-learn',
    start: '2027-05-30T08:00:00Z',
    timeZone: 'Europe/Paris',
    tab: 'upcoming',
    status: 'announced',
    discipline: 'gliding',
    city: 'saint-auban',
  },
  {
    id: 'drone-arena-cup',
    start: '2026-11-21T03:00:00Z',
    timeZone: 'Asia/Tokyo',
    tab: 'past',
    status: 'replay',
    discipline: 'drone-racing',
    city: 'tokyo',
  },
  {
    id: 'canyon-air-show',
    start: '2026-10-04T19:00:00Z',
    timeZone: 'America/Los_Angeles',
    tab: 'past',
    status: 'replay',
    discipline: 'aerobatics',
    city: 'las-vegas',
  },
  {
    id: 'aerobatics-open',
    start: '2026-09-12T18:00:00Z',
    timeZone: 'America/Los_Angeles',
    tab: 'past',
    status: 'replay',
    discipline: 'aerobatics',
    city: 'las-vegas',
  },
  {
    id: 'skydive-weekend',
    start: '2026-08-02T07:00:00Z',
    timeZone: 'Europe/Madrid',
    tab: 'past',
    status: 'replay',
    discipline: 'skydiving',
    city: 'empuriabrava',
  },
  {
    id: 'thermal-cup',
    start: '2026-07-19T07:00:00Z',
    timeZone: 'Europe/Paris',
    tab: 'past',
    status: 'replay',
    discipline: 'gliding',
    city: 'saint-auban',
  },
];

/** The four fixed status states, in the order they are documented. */
export const EVENT_STATUSES = ['announced', 'tickets', 'sold-out', 'replay'];

/** Filter order stays stable between languages. */
export const EVENT_DISCIPLINES = [
  'paragliding',
  'paramotor',
  'aerobatics',
  'skydiving',
  'gliding',
  'drone-racing',
];

export const EVENT_CITIES = [
  'annecy',
  'dubai',
  'las-vegas',
  'empuriabrava',
  'saint-auban',
  'tokyo',
];

export const EVENT_TABS = ['info', 'rules', 'faq'];

export function findEvent(id) {
  return EVENTS.find((event) => event.id === id) ?? null;
}

/**
 * Local date, day, month and time for an event, in the visitor's language
 * and the event's own time zone. One Intl call per field keeps the markup
 * free of hand-written month names.
 */
export function formatEventStart(event, language) {
  const instant = new Date(event.start);
  const options = { timeZone: event.timeZone };
  const locale = language || 'en';

  try {
    return {
      full: new Intl.DateTimeFormat(locale, {
        ...options,
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(instant),
      day: new Intl.DateTimeFormat(locale, { ...options, day: 'numeric' }).format(instant),
      month: new Intl.DateTimeFormat(locale, { ...options, month: 'short' }).format(instant),
      time: new Intl.DateTimeFormat(locale, {
        ...options,
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short',
      }).format(instant),
    };
  } catch {
    return { full: event.start, day: '', month: '', time: '' };
  }
}
