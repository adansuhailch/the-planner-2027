import { addDays, periodOf } from '../time/dates';
import { dayState, periodState, scheduleOn } from '../time/goalState';
import type { GoalHistory, PlannerDate, TimeSettings } from '../time/types';

export type Range = 'day' | 'week' | 'month' | 'year';
export type ReportGoal = {
  id: string;
  title: string;
  history: GoalHistory;
  entries: { date: PlannerDate; value: number; unit: string }[];
};

export function rangeOf(range: Range, date: PlannerDate, weekStartsOn: number) {
  if (range === 'day') return { start: date, end: date };
  if (range === 'year') {
    return { start: `${date.slice(0, 4)}-01-01`, end: `${date.slice(0, 4)}-12-31` };
  }
  return periodOf(date, range === 'week' ? 'weekly' : 'monthly', weekStartsOn);
}

/** C divided by R as a whole percent, or null when nothing was required. */
export const rate = (completed: number, required: number) =>
  required ? Math.round((completed / required) * 100) : null;

/** Formulas follow PRD FR-10. Only days that have ended are counted in rates. */
export function buildReport(
  goals: ReportGoal[],
  { start, end }: { start: PlannerDate; end: PlannerDate },
  today: PlannerDate,
  settings: TimeSettings,
) {
  const sum = { completed: 0, skipped: 0, missed: 0 };
  const months = Array.from({ length: 12 }, () => ({ completed: 0, required: 0 }));
  const days = new Map<PlannerDate, { completed: number; required: number }>();

  const perGoal = goals.map((goal) => {
    const own = { completed: 0, required: 0, periods: 0, successes: 0 };
    const seen = new Set<string>();
    for (let date = start; date <= end && date < today; date = addDays(date, 1)) {
      const type = scheduleOn(goal.history, date)?.cadence.type;
      if (type !== 'daily' && type !== 'weekdays') continue;
      const state = dayState(goal.history, date, today, settings);
      if (state !== 'completed' && state !== 'skipped' && state !== 'missed') continue;
      const day = days.get(date) ?? { completed: 0, required: 0 };
      days.set(date, day);
      const month = months[Number(date.slice(5, 7)) - 1]!;
      sum[state] += 1;
      for (const count of [own, day, month]) {
        count.required += 1;
        if (state === 'completed') count.completed += 1;
      }
    }
    // A week or month counts in the report where its end date falls.
    for (let date = start; date <= end; date = addDays(date, 1)) {
      const period = periodState(goal.history, date, today, settings);
      if (!period || period.end !== date || period.end >= today) continue;
      if (period.status === 'neutral' || seen.has(period.start)) continue;
      seen.add(period.start);
      own.periods += 1;
      if (period.status === 'success') own.successes += 1;
    }
    return { id: goal.id, title: goal.title, ...own };
  });

  // Totals record work done, so today and rest days are included.
  const totals = new Map<string, { total: number; dates: Set<PlannerDate> }>();
  for (const entry of goals.flatMap((goal) => goal.entries)) {
    if (entry.date < start || entry.date > end) continue;
    const item = totals.get(entry.unit) ?? { total: 0, dates: new Set<PlannerDate>() };
    item.total += entry.value;
    item.dates.add(entry.date);
    totals.set(entry.unit, item);
  }

  const required = sum.completed + sum.skipped + sum.missed;
  const perfect = [...days.values()].filter((d) => d.completed === d.required).length;
  return {
    ...sum,
    required,
    rate: rate(sum.completed, required),
    perfectRate: rate(perfect, days.size),
    perGoal,
    days,
    months,
    totals: [...totals].map(([unit, t]) => ({
      unit,
      total: t.total,
      average: t.total / t.dates.size,
    })),
  };
}
