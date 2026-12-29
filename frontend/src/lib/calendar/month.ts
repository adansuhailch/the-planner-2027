import { addDays, periodOf } from '../time/dates';
import { dayState, scheduleOn, type DayState } from '../time/goalState';
import type { GoalHistory, PlannerDate, TimeSettings } from '../time/types';

/** Every date in the month, plus how many blank cells come before the 1st. */
export function monthDays(anyDate: PlannerDate, weekStartsOn: number) {
  const { start, end } = periodOf(anyDate, 'monthly', weekStartsOn);
  const days: PlannerDate[] = [];
  for (let day = start; day <= end; day = addDays(day, 1)) days.push(day);
  const blanks = (new Date(`${start}T00:00:00Z`).getUTCDay() - weekStartsOn + 7) % 7;
  return { days, blanks };
}

/** What happened on one day. Weekly and monthly goals are listed but not "due" on a day. */
export function daySummary<T extends { history: GoalHistory }>(
  goals: T[],
  date: PlannerDate,
  today: PlannerDate,
  settings: TimeSettings,
) {
  const items: (T & { state: DayState })[] = [];
  let due = 0;
  let done = 0;
  let extra = 0;
  for (const goal of goals) {
    const state = dayState(goal.history, date, today, settings);
    if (state === 'outOfRange' || state === 'notScheduled') continue;
    items.push({ ...goal, state });
    const type = scheduleOn(goal.history, date)?.cadence.type;
    if (type === 'weekly' || type === 'monthly') {
      if (state === 'completed') extra += 1;
    } else if (state !== 'paused' && state !== 'rest') {
      due += 1;
      if (state === 'completed') done += 1;
    }
  }
  const rest = due === 0 && items.some((item) => item.state === 'rest');
  return { items, due, done, extra, rest };
}
