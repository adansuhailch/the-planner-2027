import type { PlannerDate, TimeSettings } from './types';

// Date-only maths is done in UTC, so daylight saving can never shift a day.
const toUtc = (date: PlannerDate) => new Date(`${date}T00:00:00Z`);
const toText = (value: Date) => value.toISOString().slice(0, 10);

export function addDays(date: PlannerDate, days: number): PlannerDate {
  const value = toUtc(date);
  value.setUTCDate(value.getUTCDate() + days);
  return toText(value);
}

export const weekdayOf = (date: PlannerDate) => toUtc(date).getUTCDay();

/** Which planner day an instant belongs to, using the user's clock and day start. */
export function plannerDate(instant: Date, settings: TimeSettings): PlannerDate {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: settings.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';
  const date = `${get('year')}-${get('month')}-${get('day')}`;
  const minutes = Number(get('hour')) * 60 + Number(get('minute'));
  return minutes < settings.dayStartMinutes ? addDays(date, -1) : date;
}

/** First and last day of the week or month that contains `date`. */
export function periodOf(date: PlannerDate, type: 'weekly' | 'monthly', weekStartsOn: number) {
  if (type === 'weekly') {
    const start = addDays(date, -((weekdayOf(date) - weekStartsOn + 7) % 7));
    return { start, end: addDays(start, 6) };
  }
  const value = toUtc(date);
  const last = new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth() + 1, 0));
  return { start: `${date.slice(0, 7)}-01`, end: toText(last) };
}
