import { plannerDate } from './dates';
import type { GoalHistory, PlannerDate, TimeSettings } from './types';

export type Override = {
  id: string;
  startsOn: PlannerDate;
  endsOn: PlannerDate;
  active: boolean; // false leaves the goal out
  target: number | null; // null keeps the normal target
  name?: string; // the special day’s name, for display
  approvedAt: string;
};

/** The special-day change in force for a goal on a date (PRD FR-06). */
export function specialOn(goal: GoalHistory, date: PlannerDate, settings: TimeSettings) {
  const covering = (goal.overrides ?? []).filter((o) => o.startsOn <= date && date <= o.endsOn);
  if (covering.length === 0) return { override: null, conflicts: [] as Override[] };
  const normal = goal.schedules.find(
    (s) => s.effectiveFrom <= date && (!s.effectiveTo || date <= s.effectiveTo),
  )?.target;

  // Making a day easier only counts if it was decided before the day started.
  const allowed = covering.filter((o) => {
    const easier = !o.active || (o.target !== null && normal != null && o.target < normal);
    return !easier || plannerDate(new Date(o.approvedAt), settings) < date;
  });
  const different = new Set(allowed.map((o) => `${o.active}:${o.target}`));
  if (different.size <= 1) return { override: allowed[0] ?? null, conflicts: [] };

  const chosen = allowed.find((o) => o.id === goal.resolutions?.[date]);
  // Unresolved: the normal schedule applies and the day is flagged.
  return chosen ? { override: chosen, conflicts: [] } : { override: null, conflicts: allowed };
}
