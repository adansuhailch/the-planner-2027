import { addDays } from '../time/dates';
import { dayState, periodState, scheduleOn } from '../time/goalState';
import type { GoalHistory, PlannerDate, TimeSettings } from '../time/types';

export type StreakUnit = 'day' | 'week' | 'month';
export type Streak = { current: number; longest: number; unit: StreakUnit };

const unitOf = { daily: 'day', weekdays: 'day', weekly: 'week', monthly: 'month' } as const;

/** Always rebuilt from history (PRD FR-08), so corrections are counted. */
export function goalStreak(goal: GoalHistory, today: PlannerDate, settings: TimeSettings): Streak {
  const streak: Streak = { current: 0, longest: 0, unit: 'day' };
  const seen = new Set<string>();

  for (let date = goal.startsOn; date <= today; date = addDays(date, 1)) {
    const version = scheduleOn(goal, date);
    if (!version) continue;
    const unit = unitOf[version.cadence.type];
    // Days, weeks and months cannot be added together, so a change starts afresh.
    if (unit !== streak.unit) Object.assign(streak, { current: 0, longest: 0, unit });

    let result: string;
    if (unit === 'day') {
      result = dayState(goal, date, today, settings);
      if (result === 'skipped' && date === today) result = 'pending';
    } else {
      const period = periodState(goal, date, today, settings)!;
      const key = `${version.effectiveFrom}:${period.start}`;
      if (seen.has(key)) continue;
      seen.add(key);
      result = period.status;
    }
    if (result === 'completed' || result === 'success') streak.current += 1;
    else if (result === 'missed' || result === 'skipped') streak.current = 0;
    streak.longest = Math.max(streak.longest, streak.current);
  }
  return streak;
}

/** A day counts when any one goal that was due that day, or any other goal, is completed. */
export function overallStreak(goals: GoalHistory[], today: PlannerDate, settings: TimeSettings) {
  let current = 0;
  let longest = 0;
  let endedBest = 0; // longest run that has already broken
  let runStart = '';
  const records = new Set<string>(); // runs that beat an earlier one

  const first = goals.map((g) => g.startsOn).sort()[0] ?? today;
  for (let date = first; date <= today; date = addDays(date, 1)) {
    let required = false;
    let completed = false;
    for (const goal of goals) {
      const state = dayState(goal, date, today, settings);
      if (state === 'completed') completed = true;
      const type = scheduleOn(goal, date)?.cadence.type;
      const daily = type === 'daily' || type === 'weekdays';
      if (daily && ['completed', 'skipped', 'pending', 'missed'].includes(state)) required = true;
    }
    if (!required) continue;
    if (completed) {
      if (current === 0) runStart = date;
      current += 1;
      longest = Math.max(longest, current);
      if (endedBest > 0 && current > endedBest) records.add(runStart);
    } else if (date < today) {
      endedBest = Math.max(endedBest, current);
      current = 0;
    }
  }
  return { current, longest, records: [...records] };
}
