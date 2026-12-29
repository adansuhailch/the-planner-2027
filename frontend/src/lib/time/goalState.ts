import { addDays, periodOf, plannerDate, weekdayOf } from './dates';
import { specialOn } from './overrides';
import type { Break, GoalHistory, PlannerDate, ScheduleVersion, TimeSettings } from './types';

export type DayState =
  | 'outOfRange'
  | 'paused'
  | 'rest'
  | 'notScheduled'
  | 'completed'
  | 'skipped'
  | 'pending'
  | 'missed';

export const scheduleOn = <T extends ScheduleVersion>(
  goal: { schedules: T[] },
  date: PlannerDate,
) =>
  goal.schedules.find(
    (s) => s.effectiveFrom <= date && (s.effectiveTo === null || date <= s.effectiveTo),
  );

/** A break protects a day only if it was approved before that day started. */
const protects = (breaks: Break[], date: PlannerDate, settings: TimeSettings) =>
  breaks.some(
    (b) =>
      b.startsOn <= date &&
      (b.endsOn === null || date <= b.endsOn) &&
      plannerDate(new Date(b.approvedAt), settings) < date,
  );

/** The order of these checks is the order of the table in PRD FR-08. */
export function dayState(
  goal: GoalHistory,
  date: PlannerDate,
  today: PlannerDate,
  settings: TimeSettings,
): DayState {
  const archived = goal.archivedOn !== null && date >= goal.archivedOn;
  const ended = goal.endsOn !== null && date > goal.endsOn;
  if (date < goal.startsOn || ended || archived) return 'outOfRange';
  if (protects(goal.pauses, date, settings)) return 'paused';
  if (protects(goal.restDays, date, settings)) return 'rest';

  const cadence = scheduleOn(goal, date)?.cadence;
  if (!cadence) return 'notScheduled';
  const special = specialOn(goal, date, settings).override;
  if (special && !special.active) return 'notScheduled';
  // A special day can bring a goal onto a weekday it would normally miss.
  if (!special && cadence.type === 'weekdays' && !cadence.weekdays.includes(weekdayOf(date))) {
    return 'notScheduled';
  }
  if (goal.completed.has(date)) return 'completed';
  if (goal.skipped.has(date)) return 'skipped';
  // For weekly and monthly goals, judge the whole period with periodState.
  return date >= today ? 'pending' : 'missed';
}

/** Result of the week or month containing `date`, for weekly and monthly goals. */
export function periodState(
  goal: GoalHistory,
  date: PlannerDate,
  today: PlannerDate,
  settings: TimeSettings,
) {
  const version = scheduleOn(goal, date);
  const cadence = version?.cadence;
  if (cadence?.type !== 'weekly' && cadence?.type !== 'monthly') return null;

  const { start, end } = periodOf(date, cadence.type, settings.weekStartsOn);
  let eligible = 0;
  let done = 0;
  for (let day = start; day <= end; day = addDays(day, 1)) {
    if (scheduleOn(goal, day) !== version) continue; // ruled by another schedule
    const state = dayState(goal, day, today, settings);
    if (['outOfRange', 'paused', 'rest', 'notScheduled'].includes(state)) continue;
    eligible += 1;
    if (state === 'completed') done += 1;
  }
  const required = Math.min(cadence.times, eligible);
  const status =
    required === 0 ? 'neutral' : done >= required ? 'success' : end >= today ? 'pending' : 'missed';
  return { type: cadence.type, start, end, done, required, status } as const;
}

/** Schedule edits start tomorrow, or next week or month for period goals. */
export function editStartsOn(
  today: PlannerDate,
  current: 'daily' | 'weekdays' | 'weekly' | 'monthly',
  weekStartsOn: number,
): PlannerDate {
  if (current === 'daily' || current === 'weekdays') return addDays(today, 1);
  return addDays(periodOf(today, current, weekStartsOn).end, 1);
}
